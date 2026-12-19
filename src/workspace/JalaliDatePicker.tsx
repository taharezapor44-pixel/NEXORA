import DatePicker from 'react-multi-date-picker'
import DateObject from 'react-date-object'
import persian from 'react-date-object/calendars/persian'
import persian_fa from 'react-date-object/locales/persian_fa'

type Props = {
  value: string
  onChange: (value: string) => void
  withTime?: boolean
}

export default function JalaliDatePicker({
  value,
  onChange,
  withTime = false,
}: Props) {
  const date = value
    ? new DateObject({
        date: value,
        calendar: persian,
        locale: persian_fa,
      })
    : null

  return (
    <DatePicker
      value={date}
      calendar={persian}
      locale={persian_fa}
      format={withTime ? 'YYYY/MM/DD HH:mm' : 'YYYY/MM/DD'}
      plugins={[]}
      timePicker={withTime}
      onChange={(selected) => {
        if (!selected) {
          onChange('')
          return
        }

        const gregorian = selected.toDate()
        const year = gregorian.getFullYear()
        const month = String(gregorian.getMonth() + 1).padStart(2, '0')
        const day = String(gregorian.getDate()).padStart(2, '0')
        const hours = String(gregorian.getHours()).padStart(2, '0')
        const minutes = String(gregorian.getMinutes()).padStart(2, '0')

        onChange(
          withTime
            ? `${year}-${month}-${day}T${hours}:${minutes}`
            : `${year}-${month}-${day}`,
        )
      }}
    />
  )
}
