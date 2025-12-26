import { Link } from 'react-router-dom'
import { Button } from '../ui/Button'

export function NotFoundPage() {
  return (
    <div className="mx-auto max-w-xl rounded-3xl border border-white/10 bg-white/5 p-8 text-center">
      <div className="text-xs text-white/50">404</div>
      <div className="mt-2 text-2xl font-bold">Страница не найдена</div>
      <div className="mt-2 text-sm text-white/70">
        Похоже, ссылка неправильная или страница ещё не сделана.
      </div>
      <div className="mt-6">
        <Link to="/">
          <Button>На главную</Button>
        </Link>
      </div>
    </div>
  )
}

