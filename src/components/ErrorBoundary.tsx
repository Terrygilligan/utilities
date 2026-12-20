import { Component } from 'react'
import type { ReactNode } from 'react'
import { t } from '../utils/i18n'

export default class ErrorBoundary extends Component<
  { children: ReactNode; resetKey?: string },
  { hasError: boolean }
> {
  state = { hasError: false }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  componentDidUpdate(prev: { resetKey?: string }) {
    if (this.state.hasError && prev.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false })
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="mt-10 rounded-2xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
          <p className="text-lg font-semibold">{t('Something went wrong')}</p>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            {t('This tool hit an unexpected error. Your other tools and saved data are unaffected.')}
          </p>
          <a
            href="/"
            className="mt-4 inline-flex h-10 items-center rounded-lg bg-sky-500/15 px-4 text-sm font-medium text-sky-600 transition hover:bg-sky-500/25 dark:text-sky-400"
          >
            {t('Back to all tools')}
          </a>
        </div>
      )
    }
    return this.props.children
  }
}
