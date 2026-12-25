import { CalendarHeart, Cake } from 'lucide-react';
import { Button } from '@astryxdesign/core/Button';
import { getTurnInfo } from '../utils/birthdays';

const formatBirthDate = (date) =>
  date.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

const formatDay = (date) =>
  date.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
  });

const ContactList = ({ contacts, selectedDate }) => {
  return (
    <div>
      {selectedDate && (
        <div className="section-head">
          <h2 className="section-title">Birthdays on {formatDay(selectedDate)}</h2>
          {contacts.length > 0 && (
            <span className="section-meta">
              {contacts.length} {contacts.length === 1 ? 'birthday' : 'birthdays'}
            </span>
          )}
        </div>
      )}

      {contacts.length === 0 && selectedDate ? (
        <div className="empty">
          <span className="empty__icon">
            <CalendarHeart aria-hidden="true" />
          </span>
          <h3 className="empty__title">No birthdays on this day</h3>
          <p className="empty__text">Pick another date to see who is celebrating.</p>
          <Button label="Pick a date" href="#calendar" className="btn btn--primary btn--sm" />
        </div>
      ) : contacts.length > 0 ? (
        <ul className="bcard-grid">
          {contacts.map((contact, index) => {
            const { daysLeft, isToday, age } = getTurnInfo(contact.birthDate);
            const tone = isToday
              ? 'today'
              : daysLeft <= 7
                ? 'week'
                : daysLeft <= 30
                  ? 'month'
                  : 'later';
            const badgeLabel = isToday
              ? 'Today'
              : daysLeft === 1
                ? 'Tomorrow'
                : `In ${daysLeft} days`;

            return (
              <li key={`${contact.name}-${index}`} className={`bcard bcard--${tone}`}>
                <div>
                  <h3 className="bcard__name">{contact.name}</h3>
                  <p className="bcard__date">{formatBirthDate(contact.birthDate)}</p>
                </div>

                <div className="bcard__meta">
                  <span className="days-pill">{badgeLabel}</span>

                  {age !== null && (
                    <span className="age-badge" role="img" aria-label={`Turns ${age}`}>
                      <span className="age-badge__label" aria-hidden="true">
                        turns
                      </span>
                      <span className="age-badge__num" aria-hidden="true">
                        {age}
                      </span>
                    </span>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      ) : null}

      {!selectedDate && (
        <div className="empty">
          <span className="empty__icon">
            <Cake aria-hidden="true" />
          </span>
          <h3 className="empty__title">Pick a date</h3>
          <p className="empty__text">
            Choose a day in the calendar to see who is celebrating.
          </p>
        </div>
      )}
    </div>
  );
};

export default ContactList;
