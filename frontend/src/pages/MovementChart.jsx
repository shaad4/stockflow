import { useId } from 'react'

const weekday = new Intl.DateTimeFormat(undefined, { weekday: 'short' })
const fullDate = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' })

export function MovementChart({ dates }) {
  const id = useId()
  const maximum = Math.max(4, ...dates.map(row => row.PURCHASE + row.SALE))
  const interval = Math.ceil(maximum / 4)
  const ceiling = interval * 4
  return (
    <figure className="movement-chart" aria-labelledby={id}>
      <figcaption id={id} className="sr-only">Daily purchase and sale transaction counts</figcaption>
      <div className="chart-axis" aria-hidden="true">{[4, 3, 2, 1, 0].map(n => <span key={n}>{n * interval}</span>)}</div>
      <div className="chart-columns" role="list" aria-label="Daily totals">
        {dates.map(({ date, PURCHASE, SALE }, index) => {
          const description = `${fullDate.format(date)}: ${PURCHASE} purchases, ${SALE} sales`
          return (
            <div key={date.getTime()} role="listitem" className="chart-slot" aria-label={description} title={description}>
              <div className="chart-bars" aria-hidden="true">
                <span className="chart-purchases" style={{ height: `${100 * PURCHASE / ceiling}%` }} />
                <span className="chart-sales" style={{ height: `${100 * SALE / ceiling}%` }} />
              </div>
              <span className="chart-day" aria-hidden="true">{dates.length <= 7 ? weekday.format(date) : index % 2 === 0 ? date.getDate() : ''}</span>
            </div>
          )
        })}
      </div>
    </figure>
  )
}
