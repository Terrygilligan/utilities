// IndexedDB store for expense receipt photos + the linked workbook handle.
// Receipts are downscaled JPEGs keyed by expense entry id — the image is the
// durable record, so it outlives the paper slip (and browser localStorage
// limits that ruled out storing photos alongside the entries).

const DB_NAME = 'uh-expenses'
const DB_VERSION = 1
const IMAGES = 'receipts'
const HANDLES = 'handles'
const MAX_DIM = 1600
const JPEG_QUALITY = 0.72

let dbPromise: Promise<IDBDatabase> | null = null

function openDb(): Promise<IDBDatabase> {
  return (dbPromise ??= new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION)
    req.onupgradeneeded = () => {
      req.result.createObjectStore(IMAGES)
      req.result.createObjectStore(HANDLES)
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  }))
}

function tx<T>(store: string, mode: IDBTransactionMode, run: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return openDb().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const t = db.transaction(store, mode)
        const req = run(t.objectStore(store))
        req.onsuccess = () => resolve(req.result)
        req.onerror = () => reject(req.error)
      }),
  )
}

const shrink = (file: Blob): Promise<Blob> =>
  new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(img.src)
      const scale = Math.min(1, MAX_DIM / Math.max(img.width, img.height))
      const c = document.createElement('canvas')
      c.width = Math.round(img.width * scale)
      c.height = Math.round(img.height * scale)
      const ctx = c.getContext('2d')
      if (!ctx) return reject(new Error('no 2d context'))
      ctx.drawImage(img, 0, 0, c.width, c.height)
      c.toBlob(
        (b) => (b ? resolve(b) : reject(new Error('jpeg encode failed'))),
        'image/jpeg',
        JPEG_QUALITY,
      )
    }
    img.onerror = () => reject(new Error('image decode failed'))
    img.src = URL.createObjectURL(file)
  })

export async function saveReceipt(id: string, file: Blob): Promise<void> {
  const blob = file.type.startsWith('image/') ? await shrink(file) : file
  await tx(IMAGES, 'readwrite', (s) => s.put(blob, id))
}

export const getReceipt = (id: string): Promise<Blob | null> =>
  tx<Blob | undefined>(IMAGES, 'readonly', (s) => s.get(id)).then((b) => b ?? null)

export const deleteReceipt = (id: string): Promise<void> =>
  tx(IMAGES, 'readwrite', (s) => s.delete(id)).then(() => {})

export const listReceiptIds = (): Promise<string[]> =>
  tx<IDBValidKey[]>(IMAGES, 'readonly', (s) => s.getAllKeys() as IDBRequest<IDBValidKey[]>).then((k) =>
    k.map(String),
  )

// Object URLs are cached per entry — list rows ask for them repeatedly.
const urlCache = new Map<string, string>()

export async function receiptUrl(id: string): Promise<string | null> {
  const cached = urlCache.get(id)
  if (cached) return cached
  const blob = await getReceipt(id)
  if (!blob) return null
  const url = URL.createObjectURL(blob)
  urlCache.set(id, url)
  return url
}

export function releaseReceiptUrl(id: string) {
  const url = urlCache.get(id)
  if (url) {
    URL.revokeObjectURL(url)
    urlCache.delete(id)
  }
}

// Linked workbook handle (File System Access) — structured-cloneable into IDB.
const HANDLE_KEY = 'expenses-workbook'

export const saveWorkbookHandle = (h: FileSystemFileHandle): Promise<void> =>
  tx(HANDLES, 'readwrite', (s) => s.put(h, HANDLE_KEY)).then(() => {})

export const loadWorkbookHandle = (): Promise<FileSystemFileHandle | null> =>
  tx<FileSystemFileHandle | undefined>(HANDLES, 'readonly', (s) => s.get(HANDLE_KEY)).then(
    (h) => h ?? null,
  )

export const clearWorkbookHandle = (): Promise<void> =>
  tx(HANDLES, 'readwrite', (s) => s.delete(HANDLE_KEY)).then(() => {})
