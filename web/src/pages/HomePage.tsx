import { Link } from 'react-router-dom'
import { Button, GhostButton } from '../ui/Button'

export function HomePage() {
  return (
    <div className="space-y-12">
      <section className="rounded-3xl border border-white/10 bg-white/5 p-8 shadow-[0_0_0_1px_rgba(255,255,255,0.04),0_40px_120px_-60px_rgba(79,70,229,0.6)] backdrop-blur">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/5 px-3 py-1 text-xs text-white/70 ring-1 ring-white/10">
              PvP 1v1 • Real-time • Demo MVP
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight md:text-5xl">
              Steal a Drop
            </h1>
            <p className="text-base leading-relaxed text-white/70 md:text-lg">
              Минимальная версия сайта “как PvP 1v1”: никнейм → поиск соперника →
              готовность → отсчёт → кто быстрее нажал “Steal” после старта — тот
              выиграл.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <Link to="/play">
              <Button className="w-full sm:w-auto">Играть сейчас</Button>
            </Link>
            <a
              href="#how"
              className="w-full sm:w-auto"
              onClick={(e) => {
                e.preventDefault()
                document.getElementById('how')?.scrollIntoView({ behavior: 'smooth' })
              }}
            >
              <GhostButton className="w-full sm:w-auto">
                Как это работает
              </GhostButton>
            </a>
          </div>
        </div>
      </section>

      <section id="how" className="grid gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-white/10 bg-white/5 p-6">
          <div className="text-xs text-white/50">Шаг 1</div>
          <div className="mt-2 text-lg font-semibold">Ник + очередь</div>
          <p className="mt-2 text-sm leading-relaxed text-white/70">
            Вводишь ник, жмёшь “Найти матч”. Сервер ставит тебя в очередь.
          </p>
        </div>
        <div className="rounded-2xl border border-white/10 bg-white/5 p-6">
          <div className="text-xs text-white/50">Шаг 2</div>
          <div className="mt-2 text-lg font-semibold">Комната 1v1</div>
          <p className="mt-2 text-sm leading-relaxed text-white/70">
            Когда нашёлся соперник — вы попадаете в комнату и отмечаете готовность.
          </p>
        </div>
        <div className="rounded-2xl border border-white/10 bg-white/5 p-6">
          <div className="text-xs text-white/50">Шаг 3</div>
          <div className="mt-2 text-lg font-semibold">“Steal” после старта</div>
          <p className="mt-2 text-sm leading-relaxed text-white/70">
            Сервер даёт общий старт по времени. Кто первый нажал после старта —
            победил.
          </p>
        </div>
      </section>

      <section className="rounded-2xl border border-white/10 bg-white/5 p-6">
        <div className="text-sm font-semibold">Важно</div>
        <p className="mt-2 text-sm leading-relaxed text-white/70">
          Этот репозиторий — учебный MVP. Если ты хочешь “1 в 1 как bloxybet” со
          ставками/предметами/платежами — нужны юридика, KYC/AML (в некоторых
          странах), политика возвратов, антифрод, безопасность, провайдер платежей и
          “provably fair”.
        </p>
      </section>
    </div>
  )
}

