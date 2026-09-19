import { useState, type FormEvent } from 'react'
import { umrahNights, umrahOriginOptions, umrahRooms } from '../../data/umrah'
import type { UmrahNights, UmrahRoom, UmrahSearch } from '../../types/umrah'
import { OptionField } from './OptionField'
import { PassengerCabinField } from './PassengerCabinField'
import { SearchTabs } from './SearchTabs'
import { TravelDateField } from './TravelDateField'

const fieldLine = 'col-span-full border-b border-slate-200 pb-4 lg:col-span-1'

type UmrahSearchFormProps = {
  search: UmrahSearch
  onChange: (patch: Partial<UmrahSearch>) => void
  onSubmit: () => void
}

export function UmrahSearchForm({ search, onChange, onSubmit }: UmrahSearchFormProps) {
  const [error, setError] = useState('')
  const origins = umrahOriginOptions()

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (!search.from) {
      setError('Please select a departure city.')
      return
    }
    if (!search.departDate) {
      setError('Please select a departure date.')
      return
    }
    setError('')
    onSubmit()
  }

  return (
    <div className="mx-auto max-w-7xl pb-10 sm:mt-10 sm:pb-14 xl:max-w-full">
      <SearchTabs />
      <form
        onSubmit={handleSubmit}
        className="-mt-px rounded-b-2xl bg-white px-4 pt-4 pb-5 shadow-sm sm:rounded-b-md sm:rounded-tr-md sm:px-7 sm:pt-5 sm:pb-6 md:pr-7 md:pl-12"
      >
        <div className="grid grid-cols-2 gap-2 sm:gap-4 lg:grid-cols-4 lg:items-end lg:gap-6">
          <OptionField
            label="From Where ?"
            value={search.from.code}
            options={origins}
            onChange={(code) => {
              const next = origins.find((origin) => origin.id === code)
              if (next) onChange({ from: next.airport })
            }}
            className={fieldLine}
          />
          <OptionField
            label="How Long ?"
            value={search.nights}
            options={umrahNights}
            onChange={(nights: UmrahNights) => onChange({ nights })}
            className={fieldLine}
          />
          <TravelDateField
            label="Leaving On ?"
            value={search.departDate}
            onChange={(departDate) => onChange({ departDate })}
            className="col-span-full h-auto border-b border-slate-200 pb-4 md:h-full lg:col-span-1"
          />
          <OptionField
            label="Room ?"
            value={search.room}
            options={umrahRooms}
            onChange={(room: UmrahRoom) => onChange({ room })}
            className={fieldLine}
          />
        </div>

        <div className="flex flex-col items-stretch justify-between gap-4 pt-6 sm:items-center sm:gap-6 sm:pt-[42px] md:flex-row md:gap-4">
          <div className="w-full border-b border-slate-200 pb-4 md:w-auto md:border-0 md:pb-0">
            <PassengerCabinField
              passengers={search.passengers}
              onPassengersChange={(passengers) => onChange({ passengers })}
              className="h-auto w-full md:h-full"
            />
          </div>
          <button
            type="submit"
            className="h-auto w-full rounded-md bg-naall-navy px-5 py-3 text-sm font-semibold text-white hover:bg-naall-deep sm:w-auto sm:px-10 sm:py-[18px] sm:text-base"
          >
            Find Packages
          </button>
        </div>
        {error ? <p className="mt-3 text-sm font-medium text-red-600">{error}</p> : null}
      </form>
    </div>
  )
}
