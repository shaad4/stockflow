import { useId, useState } from 'react'

const weekday = new Intl.DateTimeFormat(undefined, { weekday: 'short' })
const fullDate = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' })

export function MovementChart({ dates }) {
  const id = useId()
  const [selectedDate, setSelectedDate] = useState(null)
  const selected = dates.find(row => row.date.getTime() === selectedDate) ?? dates.at(-1)
  const maximum = Math.max(...dates.map(row => row.PURCHASE + row.SALE))
  const interval = Math.max(1, Math.ceil(maximum / 4))
  const ceiling = interval * 4

  return (
    <figure className="movement-figure" aria-labelledby={id}>
      <figcaption id={id} className="movement-caption">
        <span>Transactions per day</span>
        <span className="movement-key"><i /> Purchases</span>
        <span className="movement-key"><i /> Sales</span>
      </figcaption>
      {maximum > 0 ? <>
        <div className="movement-plot">
          <div className="movement-axis" aria-hidden="true">
            {[4, 3, 2, 1, 0].map(n => <span key={n}>{n * interval}</span>)}
          </div>
          <div className="movement-columns" role="group" aria-label="Daily stock movements">
            {dates.map(({ date, PURCHASE, SALE }, index) => {
              const stamp = date.getTime()
              const dayLabel = fullDate.format(date)
              return (
                <button type="button" key={stamp} aria-label={`${dayLabel}, ${PURCHASE} purchases, ${SALE} sales`}
                  className="movement-column" aria-pressed={selected.date.getTime() === stamp}
                  onClick={() => setSelectedDate(stamp)} onFocus={() => setSelectedDate(stamp)}
                  onPointerEnter={e => { if (e.pointerType === 'mouse') setSelectedDate(stamp) }}>
                  <span className="movement-bars" aria-hidden="true">
                    <span style={{ height: `${100 * PURCHASE / ceiling}%` }} />
                    <span style={{ height: `${100 * SALE / ceiling}%` }} />
                  </span>
                  <span className="movement-day" aria-hidden="true">{dates.length <= 7 ? weekday.format(date) : index % 2 === 0 ? date.getDate() : ''}</span>
                </button>
              )
            })}
          </div>
        </div>
        <div className="movement-readout">
          <time dateTime={selected.date.toLocaleDateString('en-CA')}>{fullDate.format(selected.date)}</time>
          <span>{selected.PURCHASE} {selected.PURCHASE === 1 ? 'purchase' : 'purchases'}</span>
          <span>{selected.SALE} {selected.SALE === 1 ? 'sale' : 'sales'}</span>
        </div>
      </> : <div className="chart-empty">
        <p>No movements recorded in this period.</p>
        <span>{fullDate.format(dates[0].date)} – {fullDate.format(dates.at(-1).date)}</span>
      </div>}
    </figure>
  )
}
