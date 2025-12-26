import { Link, NavLink, useLocation } from 'react-router-dom'

function cx(...parts: Array<string | false | null | undefined>) {
  return parts.filter(Boolean).join(' ')
}

export function AppNav() {
  const { pathname } = useLocation()
  const isMatch = pathname.startsWith('/match/')

  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-[#070a12]/70 backdrop-blur">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-4">
        <Link to="/" className="flex items-center gap-3">
          <div className="grid size-9 place-items-center rounded-xl bg-white/10 ring-1 ring-white/10">
            <span className="text-sm font-extrabold tracking-tight">S</span>
          </div>
          <div className="leading-tight">
            <div className="text-sm font-semibold">Steal a Drop</div>
            <div className="text-xs text-white/50">PvP 1v1 demo</div>
          </div>
        </Link>

        <nav className="flex items-center gap-2 text-sm">
          <NavLink
            to="/"
            className={({ isActive }) =>
              cx(
                'rounded-lg px-3 py-2 text-white/70 hover:bg-white/10 hover:text-white',
                isActive && 'bg-white/10 text-white',
              )
            }
          >
            Главная
          </NavLink>
          <NavLink
            to="/play"
            className={({ isActive }) =>
              cx(
                'rounded-lg px-3 py-2 text-white/70 hover:bg-white/10 hover:text-white',
                (isActive || isMatch) && 'bg-white/10 text-white',
              )
            }
          >
            Играть
          </NavLink>
        </nav>
      </div>
    </header>
  )
}

