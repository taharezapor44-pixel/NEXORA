import DatePicker from 'react-multi-date-picker'
import DateObject from 'react-date-object'
import persian from 'react-date-object/calendars/persian'
import persian_fa from 'react-date-object/locales/persian_fa'
import gregorian from 'react-date-object/calendars/gregorian'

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
        date: value.replace('T', ' '),
        calendar: gregorian,
      }).convert(persian)
    : null

  return (
    <DatePicker
      value={date}
      calendar={persian}
      locale={persian_fa}
      format={withTime ? 'YYYY/MM/DD HH:mm' : 'YYYY/MM/DD'}
      calendarPosition="bottom-right"
      onChange={(selected) => {
        if (!selected) {
          onChange('')
          return
        }

        const converted = selected.convert(gregorian)
        onChange(
          withTime
            ? `${converted.format('YYYY-MM-DD')}T${converted.format('HH:mm')}`
            : converted.format('YYYY-MM-DD'),
        )
      }}
      timePicker={withTime}
      inputClass="jalali-date-input"
      editable={false}
      placeholder={withTime ? 'تاریخ و ساعت شمسی' : 'تاریخ شمسی'}
    />
  )
}
