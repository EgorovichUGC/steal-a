import { Outlet } from 'react-router-dom'
import { AppNav } from './Nav'

export function Layout() {
  return (
    <div className="min-h-dvh">
      <AppNav />
      <main className="mx-auto w-full max-w-6xl px-4 pb-16 pt-10">
        <Outlet />
      </main>
      <footer className="mx-auto w-full max-w-6xl px-4 pb-10 text-xs text-white/50">
        <div className="border-t border-white/10 pt-6">
          <p>
            Steal a Drop — demo MVP. Для продакшена нужны аккаунты, база данных,
            защита, логирование и юридическая проверка.
          </p>
        </div>
      </footer>
    </div>
  )
}

