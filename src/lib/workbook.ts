// Live workbook: link an .xlsx file on disk once, then every expense save
// rewrites it automatically — the sheet is always current without manual
// export. Uses the File System Access API (Chrome/Edge/Android); callers
// feature-detect via workbookSupported() and fall back to manual export.

interface SaveFilePickerOptions {
  suggestedName?: string
  types?: { description?: string; accept: Record<string, string[]> }[]
}

declare global {
  interface Window {
    showSaveFilePicker?: (options?: SaveFilePickerOptions) => Promise<FileSystemFileHandle>
  }
  interface FileSystemHandle {
    queryPermission(descriptor?: { mode?: 'read' | 'readwrite' }): Promise<PermissionState>
    requestPermission(descriptor?: { mode?: 'read' | 'readwrite' }): Promise<PermissionState>
  }
}

export const workbookSupported = () => typeof window.showSaveFilePicker === 'function'

export async function pickWorkbook(): Promise<FileSystemFileHandle | null> {
  if (!window.showSaveFilePicker) return null
  try {
    return await window.showSaveFilePicker({
      suggestedName: 'expenses.xlsx',
      types: [
        {
          description: 'Excel workbook',
          accept: {
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
          },
        },
      ],
    })
  } catch {
    return null // user cancelled the picker
  }
}

// Write permission persists per handle but may need re-granting after a
// browser restart; request mode must be called from a user gesture.
export async function ensureWritable(
  handle: FileSystemFileHandle,
  request = false,
): Promise<boolean> {
  const opts = { mode: 'readwrite' as const }
  if ((await handle.queryPermission(opts)) === 'granted') return true
  return request && (await handle.requestPermission(opts)) === 'granted'
}

export async function writeWorkbook(handle: FileSystemFileHandle, bytes: Uint8Array): Promise<void> {
  const w = await handle.createWritable()
  await w.write(
    new Blob([bytes.slice()], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    }),
  )
  await w.close()
}
