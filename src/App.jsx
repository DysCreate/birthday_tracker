import { useState, useRef, useEffect, useMemo } from 'react';
import * as XLSX from 'xlsx';
import {
  motion,
  useScroll,
  useTransform,
  useReducedMotion,
  useMotionValue,
  useMotionValueEvent,
  useSpring,
} from 'framer-motion';
import { Button } from '@astryxdesign/core/Button';
import { Riffle } from '@lucasmarkes/hairline/react';

const MotionSpan = motion.span;
const MotionSvg = motion.svg;
import FileUpload from './components/FileUpload';
import DatePicker from './components/DatePicker';
import ContactList from './components/ContactList';
import Reveal from './components/Reveal';
import { getTurnInfo } from './utils/birthdays';
import { Bell, BellOff, BellRing, Cake, Check, Info, Plus, X } from 'lucide-react';
import { CakeDoodle } from './components/Doodles';
import {
  scheduleAllBirthdayNotifications,
  cancelAllNotifications,
  checkNotificationPermission,
  saveContactsToStorage,
  loadContactsFromStorage,
  clearContactsFromStorage,
  isNative,
} from './utils/notifications';

const HOW_TO_STEPS = [
  'Prepare an Excel file with columns named "Name" and "BirthDate"',
  'Upload your file using the drop zone above',
  'Select a date from the calendar to view birthdays',
  'Enable birthday reminders to get notified 1 day before each birthday',
];

const CONFETTI_COLORS = [
  'var(--blue)',
  'var(--pink)',
  'var(--pink-bright)',
  'var(--on-blue)',
  'var(--blue-soft)',
];

/* Deterministic scatter so re-renders never reshuffle the confetti mid-burst. */
const seeded = (index, salt) => {
  const value = Math.sin(index * 12.9898 + salt * 78.233) * 43758.5453;
  return value - Math.floor(value);
};

const whenLabel = ({ daysLeft, isToday }) =>
  isToday ? 'today' : daysLeft === 1 ? 'tomorrow' : `in ${daysLeft} days`;

function Marquee({ items }) {
  if (items.length === 0) {
    return (
      <div className="marquee">
        <p className="marquee__static">No birthdays this week</p>
      </div>
    );
  }

  const group = (copy) => (
    <span className="marquee__group">
      {items.map((item, index) => (
        <span className="marquee__item" key={`${copy}-${index}`}>
          <span>{item.name}</span>
          <span className="marquee__when">{whenLabel(item)}</span>
          <span className="marquee__star" aria-hidden="true">
            ✦
          </span>
        </span>
      ))}
    </span>
  );

  return (
    <div className="marquee">
      <div className="marquee__track" aria-hidden="true">
        {group('a')}
        {group('b')}
      </div>
      <p className="sr-only">
        Birthdays this week: {items.map((item) => `${item.name}, ${whenLabel(item)}`).join('; ')}.
      </p>
    </div>
  );
}

function SiteHeader({ hasContacts, scrolled }) {
  return (
    <header className={`site-header${scrolled ? ' is-scrolled' : ''}`}>
      <div className="header-inner">
        <a href="#top" className="brand">
          <span className="brand__mark">
            <CakeDoodle className="brand__icon" />
          </span>
          <span className="brand__name">Birthday Tracker</span>
        </a>

        <nav aria-label="Page sections" className="nav">
          <a className="nav-link" href="#upload">
            Upload
          </a>
          {hasContacts ? (
            <>
              <a className="nav-link" href="#calendar">
                Calendar
              </a>
              <a className="nav-link" href="#birthdays">
                Birthdays
              </a>
            </>
          ) : (
            <a className="nav-link" href="#how-it-works">
              How it works
            </a>
          )}
        </nav>

        <a href="#upload" className="header-cta" aria-label="Add birthdays">
          <span className="header-cta__text">Add birthdays</span>
          <Plus className="header-cta__icon" aria-hidden="true" />
        </a>
      </div>
    </header>
  );
}

function Hero({ next, todayCount, contactsCount, weekCount }) {
  const heroRef = useRef(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });

  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const smoothX = useSpring(pointerX, { stiffness: 110, damping: 18, mass: 0.6 });
  const smoothY = useSpring(pointerY, { stiffness: 110, damping: 18, mass: 0.6 });

  const handlePointerMove = (event) => {
    if (reduce || event.pointerType !== 'mouse' || !heroRef.current) return;
    const rect = heroRef.current.getBoundingClientRect();
    pointerX.set((event.clientX - rect.left) / rect.width - 0.5);
    pointerY.set((event.clientY - rect.top) / rect.height - 0.5);
  };

  const handlePointerLeave = () => {
    pointerX.set(0);
    pointerY.set(0);
  };

  const cloudAScroll = useTransform(scrollYProgress, [0, 1], [0, 40]);
  const cloudBScroll = useTransform(scrollYProgress, [0, 1], [0, -20]);
  const sunScrollY = useTransform(scrollYProgress, [0, 1], [0, 130]);

  const sunX = useTransform(smoothX, [-0.5, 0.5], [-20, 20]);
  const sunPointerY = useTransform(smoothY, [-0.5, 0.5], [-14, 14]);
  const sunY = useTransform([sunScrollY, sunPointerY], ([scroll, pointer]) => scroll + pointer);

  const cloudAX = useTransform([cloudAScroll, smoothX], ([scroll, pointer]) => scroll - pointer * 36);
  const cloudAY = useTransform(smoothY, [-0.5, 0.5], [14, -14]);
  const cloudBX = useTransform([cloudBScroll, smoothX], ([scroll, pointer]) => scroll + pointer * 48);
  const cloudBY = useTransform(smoothY, [-0.5, 0.5], [-18, 18]);

  const waveBackY = useTransform(scrollYProgress, [0, 1], ['0%', '-10%']);
  const waveBackX = useTransform(scrollYProgress, [0, 1], ['0%', '-3%']);
  const waveFrontY = useTransform(scrollYProgress, [0, 1], ['0%', '-26%']);
  const waveFrontX = useTransform(scrollYProgress, [0, 1], ['0%', '4%']);
  const copyY = useTransform(scrollYProgress, [0, 1], ['0%', '16%']);
  const figureY = useTransform(scrollYProgress, [0, 1], ['0%', '-6%']);

  const dateLabel = next
    ? next.next.toLocaleDateString('en-US', {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
      })
    : '';

  return (
    <section
      ref={heroRef}
      className="hero"
      aria-labelledby={next ? 'next-up-name' : 'hero-title'}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      <div className="hero__scene" aria-hidden="true">
        <MotionSpan
          className="hero__sun"
          style={{ x: reduce ? 0 : sunX, y: reduce ? 0 : sunY }}
        />

        <MotionSvg
          className="hero__cloud hero__cloud--a"
          style={{ x: reduce ? 0 : cloudAX, y: reduce ? 0 : cloudAY }}
          viewBox="0 0 170 64"
          focusable="false"
        >
          <path d="M28 56C12 56 2 46 2 34c0-11 8-19 20-21C27 5 42 0 55 0c16 0 29 8 35 20 5-3 11-5 18-5 15 0 27 9 31 22 8 1 14 6 14 12 0 4-4 7-10 7H28z" />
        </MotionSvg>

        <MotionSvg
          className="hero__cloud hero__cloud--b"
          style={{ x: reduce ? 0 : cloudBX, y: reduce ? 0 : cloudBY }}
          viewBox="0 0 170 64"
          focusable="false"
        >
          <path d="M28 56C12 56 2 46 2 34c0-11 8-19 20-21C27 5 42 0 55 0c16 0 29 8 35 20 5-3 11-5 18-5 15 0 27 9 31 22 8 1 14 6 14 12 0 4-4 7-10 7H28z" />
        </MotionSvg>

        <div className="hero__waves">
          <MotionSvg
            style={{
              y: reduce ? 0 : waveBackY,
              x: reduce ? 0 : waveBackX,
            }}
            viewBox="0 0 1440 160"
            preserveAspectRatio="none"
            focusable="false"
          >
            <path
              className="hero__wave-back"
              d="M0 72 C120 24 240 24 360 64 C480 104 600 112 720 72 C840 32 960 24 1080 56 C1200 88 1320 104 1440 64 V160 H0 Z"
            />
            <path
              className="hero__wave-line"
              d="M0 72 C120 24 240 24 360 64 C480 104 600 112 720 72 C840 32 960 24 1080 56 C1200 88 1320 104 1440 64"
            />
          </MotionSvg>

          <MotionSvg
            style={{
              y: reduce ? 0 : waveFrontY,
              x: reduce ? 0 : waveFrontX,
            }}
            viewBox="0 0 1440 160"
            preserveAspectRatio="none"
            focusable="false"
          >
            <path
              className="hero__wave-front"
              d="M0 104 C140 64 280 56 420 88 C560 120 700 136 840 104 C980 72 1120 48 1260 72 C1340 86 1400 92 1440 88 V160 H0 Z"
            />
          </MotionSvg>
        </div>
      </div>

      <div className="hero__inner">
        <motion.div
          className="hero__copy"
          style={{ y: reduce ? 0 : copyY }}
        >
          {next ? (
            <>
              <h2 className="hero__name" id="next-up-name">
                {next.name}
              </h2>
              <p className="hero__date">
                {next.isToday ? 'Celebrating today' : `Next up on ${dateLabel}`}
              </p>

              {next.isToday ? (
                <p className="hero__countdown hero__countdown--today">Today</p>
              ) : (
                <p className="hero__countdown">
                  <span className="hero__numeral">{next.daysLeft}</span>
                  <span className="hero__unit">
                    {next.daysLeft === 1 ? 'day to go' : 'days to go'}
                  </span>
                </p>
              )}

              {next.age !== null && <p className="hero__turns">Turns {next.age}</p>}

              <div className="hero__actions">
                <Button
                  label="Pick a date"
                  href="#calendar"
                  className="btn btn--light"
                />
              </div>

              <ul className="hero__facts">
                <li>
                  <strong>{contactsCount}</strong> birthdays saved
                </li>
                <li>
                  <strong>{weekCount}</strong> in the next 7 days
                </li>
                {todayCount > 0 && (
                  <li>
                    <strong>{todayCount}</strong> today
                  </li>
                )}
              </ul>
            </>
          ) : (
            <>
              <h2 className="hero__title" id="hero-title">
                Never miss a big day.
              </h2>
              <p className="hero__lead">
                Add a spreadsheet of names and birthdays and every one lands on the
                calendar.
              </p>

              <div className="hero__actions">
                <Button
                  label="Add birthdays"
                  href="#upload"
                  className="btn btn--light"
                />
                <Button
                  label="See how it works"
                  href="#how-it-works"
                  className="btn btn--ghost"
                />
              </div>

              <ul className="hero__facts">
                <li>Excel and CSV upload</li>
                <li>Calendar view</li>
                <li>Reminders on mobile</li>
              </ul>
            </>
          )}
        </motion.div>

        <motion.div
          className="hero__figure"
          style={{ y: reduce ? 0 : figureY }}
        >
          <Riffle
            className="hero__figure-art"
            theme="dark"
            intensity={0.55}
            label="A tray of birthday cards. Move over a card to pull it out, or use the arrow keys."
          />
          <p className="hero__figure-note">Move over a card to pull it out</p>
        </motion.div>
      </div>
    </section>
  );
}

const readInitialBirthdays = () => {
  const saved = loadContactsFromStorage() || [];
  const today = new Date();

  return {
    contacts: saved,
    selectedDate: saved.length > 0 ? today : null,
    filteredContacts:
      saved.length > 0
        ? saved.filter(
            (contact) =>
              contact.birthDate.getMonth() === today.getMonth() &&
              contact.birthDate.getDate() === today.getDate()
          )
        : [],
  };
};

function App() {
  const [initialData] = useState(readInitialBirthdays);
  const [contacts, setContacts] = useState(initialData.contacts);
  const [selectedDate, setSelectedDate] = useState(initialData.selectedDate);
  const [filteredContacts, setFilteredContacts] = useState(initialData.filteredContacts);
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);
  const [notificationStatus, setNotificationStatus] = useState(null);
  const [showNotificationBanner, setShowNotificationBanner] = useState(false);
  const [parseError, setParseError] = useState(null);
  const [confettiOn, setConfettiOn] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const datePickerRef = useRef(null);
  const shouldScrollRef = useRef(false);

  const { scrollY } = useScroll();
  useMotionValueEvent(scrollY, 'change', (latest) => {
    const nextScrolled = latest > 28;
    setScrolled((prev) => (prev === nextScrolled ? prev : nextScrolled));
  });

  const turned = useMemo(
    () => contacts.map((contact) => ({ ...contact, ...getTurnInfo(contact.birthDate) })),
    [contacts]
  );

  const nextUp = useMemo(
    () =>
      turned.reduce(
        (best, person) => (!best || person.daysLeft < best.daysLeft ? person : best),
        null
      ),
    [turned]
  );

  const todayCount = useMemo(() => turned.filter((person) => person.isToday).length, [turned]);
  const hasToday = todayCount > 0;

  const weekItems = useMemo(
    () =>
      turned
        .filter((person) => person.daysLeft <= 7)
        .sort((a, b) => a.daysLeft - b.daysLeft)
        .slice(0, 12),
    [turned]
  );

  const confettiPieces = useMemo(
    () =>
      Array.from({ length: 60 }, (_, index) => ({
        left: `${(seeded(index, 1) * 100).toFixed(2)}%`,
        drift: `${Math.round((seeded(index, 2) - 0.5) * 260)}px`,
        spin: `${Math.round(200 + seeded(index, 3) * 520)}deg`,
        fall: `${(0.9 + seeded(index, 4) * 0.6).toFixed(2)}s`,
        color: CONFETTI_COLORS[index % CONFETTI_COLORS.length],
        round: index % 3 === 0,
      })),
    []
  );

  useEffect(() => {
    if (isNative()) {
      checkNotificationPermission().then((granted) => {
        setNotificationsEnabled(granted);
      });
    }
  }, []);

  useEffect(() => {
    if (!shouldScrollRef.current || contacts.length === 0 || !datePickerRef.current) return;
    shouldScrollRef.current = false;

    const timer = setTimeout(() => {
      datePickerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 300);

    return () => clearTimeout(timer);
  }, [contacts]);

  useEffect(() => {
    if (!hasToday) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const start = setTimeout(() => setConfettiOn(true), 0);
    const stop = setTimeout(() => setConfettiOn(false), 1900);
    return () => {
      clearTimeout(start);
      clearTimeout(stop);
    };
  }, [hasToday]);

  const parseDate = (dateValue) => {
    if (!dateValue) return null;

    if (dateValue instanceof Date) {
      return isNaN(dateValue.getTime()) ? null : dateValue;
    }

    if (typeof dateValue === 'number') {
      const excelEpoch = new Date(1899, 11, 30);
      const date = new Date(excelEpoch.getTime() + dateValue * 86400000);
      return isNaN(date.getTime()) ? null : date;
    }

    if (typeof dateValue === 'string') {
      const trimmed = dateValue.trim();
      const ddmmyyyyPattern = /^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/;
      const match = trimmed.match(ddmmyyyyPattern);

      if (match) {
        const day = parseInt(match[1], 10);
        const month = parseInt(match[2], 10);
        const year = parseInt(match[3], 10);

        if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
          const date = new Date(year, month - 1, day);
          if (date.getDate() === day && date.getMonth() === month - 1) {
            return date;
          }
        }
      }

      return null;
    }

    return null;
  };

  const handleEnableNotifications = async () => {
    if (contacts.length === 0 || !isNative()) return;

    const result = await scheduleAllBirthdayNotifications(contacts);
    setNotificationStatus(result);
    setShowNotificationBanner(true);

    if (!result.permissionDenied) {
      setNotificationsEnabled(true);
      setTimeout(() => setShowNotificationBanner(false), 5000);
    }
  };

  const handleDisableNotifications = async () => {
    await cancelAllNotifications();
    setNotificationsEnabled(false);
    setNotificationStatus(null);
    setShowNotificationBanner(false);
  };

  const handleFileUpload = async (file) => {
    if (!file) {
      setContacts([]);
      setFilteredContacts([]);
      setSelectedDate(null);
      clearContactsFromStorage();
      setNotificationStatus(null);
      setParseError(null);
      return;
    }

    const reader = new FileReader();

    reader.onload = async (e) => {
      try {
        const data = new Uint8Array(e.target.result);
        const workbook = XLSX.read(data, { type: 'array' });
        const firstSheet = workbook.Sheets[workbook.SheetNames[0]];

        const jsonData = XLSX.utils.sheet_to_json(firstSheet, { header: 1 });

        const firstRow = jsonData[0];
        const hasHeaders = firstRow && firstRow.length >= 2 &&
                          (String(firstRow[0]).toLowerCase().includes('name') ||
                           String(firstRow[1]).toLowerCase().includes('birth') ||
                           String(firstRow[1]).toLowerCase().includes('date'));

        const startRow = hasHeaders ? 1 : 0;

        const MAX_CONTACTS = 5000;
        if (jsonData.length - startRow > MAX_CONTACTS) {
          alert(`File contains too many contacts. Maximum allowed is ${MAX_CONTACTS}.`);
          return;
        }

        const sanitizeName = (raw) => {
          let name = String(raw).trim();
          if (name.length > 200) {
            name = name.substring(0, 200);
          }
          return name.split('').filter((c) => {
            const code = c.charCodeAt(0);
            return code >= 0x20 || code === 0x09 || code === 0x0A || code === 0x0D;
          }).join('');
        };

        const parsedContacts = jsonData
          .slice(startRow)
          .map((row) => {
            if (!row || row.length < 2) {
              return null;
            }

            const name = sanitizeName(row[0]);
            const dateValue = row[1];

            if (!name || !dateValue) {
              return null;
            }

            const birthDate = parseDate(dateValue);
            if (!birthDate) {
              return null;
            }

            return {
              name: name,
              birthDate: birthDate,
            };
          })
          .filter((contact) => contact !== null);

        if (parsedContacts.length === 0) {
          setParseError('No valid contacts found. Make sure your file has two columns: "Name" and "BirthDate" (DD-MM-YYYY format).');
          return;
        }

        setParseError(null);
        shouldScrollRef.current = true;
        setContacts(parsedContacts);

        saveContactsToStorage(parsedContacts);

        const today = new Date();
        setSelectedDate(today);

        const todayBirthdays = parsedContacts.filter((contact) => {
          return contact.birthDate.getMonth() === today.getMonth() &&
                 contact.birthDate.getDate() === today.getDate();
        });
        setFilteredContacts(todayBirthdays);

        if (isNative()) {
          const hasPermission = await checkNotificationPermission();
          if (hasPermission) {
            const result = await scheduleAllBirthdayNotifications(parsedContacts);
            setNotificationStatus(result);
            setNotificationsEnabled(true);
            setShowNotificationBanner(true);
            setTimeout(() => setShowNotificationBanner(false), 5000);
          }
        }
      } catch (error) {
        console.error('Error parsing file:', error);
        setParseError('Failed to read file. Please upload a valid .xlsx, .xls, or .csv file with "Name" and "BirthDate" columns.');
      }
    };

    reader.readAsArrayBuffer(file);
  };

  const handleDateSelect = (date) => {
    setSelectedDate(date);

    const filtered = contacts.filter((contact) => {
      return contact.birthDate.getMonth() === date.getMonth() &&
             contact.birthDate.getDate() === date.getDate();
    });

    setFilteredContacts(filtered);
  };

  const notificationDenied = notificationStatus?.permissionDenied;

  return (
    <>
      {confettiOn && (
        <div className="confetti" aria-hidden="true">
          {confettiPieces.map((piece, index) => (
            <span
              key={index}
              className={`confetti__piece${piece.round ? ' confetti__piece--round' : ''}`}
              style={{
                left: piece.left,
                background: piece.color,
                '--drift': piece.drift,
                '--spin': piece.spin,
                '--fall': piece.fall,
              }}
            />
          ))}
        </div>
      )}

      <div className="app-shell" id="top">
        <Marquee items={weekItems} />

        <SiteHeader hasContacts={contacts.length > 0} scrolled={scrolled} />

<<<<<<< HEAD
        <main>
          <Hero
            next={nextUp}
            todayCount={todayCount}
            contactsCount={contacts.length}
            weekCount={weekItems.length}
          />
=======
            <nav aria-label="Page sections" className="nav">
              {contacts.length > 0 && (
                <>
                  <a className="nav-pill" href="#calendar">
                    Calendar
                  </a>
                  <a className="nav-pill" href="#birthdays">
                    Birthdays
                  </a>
                </>
              )}
            </nav>
>>>>>>> 53214eea2f6926579621d2f2f686a44b64cc40a6

          <div className="page">
            {parseError && (
              <div className="alert" role="alert">
                <span className="alert__icon" aria-hidden="true">
                  !
                </span>
                <p className="alert__text">{parseError}</p>
                <button
                  type="button"
                  aria-label="Dismiss error message"
                  onClick={() => setParseError(null)}
                  className="icon-btn"
                >
                  <X aria-hidden="true" />
                </button>
              </div>
            )}

            <Reveal as="section" id="upload" className="section">
              <div className="section-head">
                <h2 className="section-title">Your birthday list</h2>
                <span className="section-meta">
                  {contacts.length > 0
                    ? `${contacts.length} ${contacts.length === 1 ? 'birthday' : 'birthdays'} saved`
                    : 'Start here'}
                </span>
              </div>

              <FileUpload onFileUpload={handleFileUpload} />
            </Reveal>

            {contacts.length > 0 && (
              <>
                <Reveal
                  as="section"
                  id="reminders"
                  className="section"
                  aria-label="Birthday reminders"
                >
                  <div className="panel">
                    <div className="reminder__row">
                      <div className="reminder__identity">
                        <span className={`reminder__icon${notificationsEnabled ? ' is-on' : ''}`}>
                          {notificationsEnabled ? (
                            <BellRing aria-hidden="true" />
                          ) : (
                            <Bell aria-hidden="true" />
                          )}
                        </span>

                        <div>
                          <h2 className="reminder__title">Birthday reminders</h2>
                          <p className="reminder__text">
                            {notificationsEnabled
                              ? 'You get a notification one day before each birthday'
                              : 'Get a notification one day before each birthday'}
                          </p>
                        </div>
                      </div>

                      <Button
                        label={notificationsEnabled ? 'Disable reminders' : 'Enable reminders'}
                        onClick={
                          notificationsEnabled
                            ? handleDisableNotifications
                            : handleEnableNotifications
                        }
                        isDisabled={!isNative()}
                        aria-pressed={notificationsEnabled}
                        className={`btn ${
                          notificationsEnabled ? 'btn--outline' : 'btn--primary'
                        }`}
                      />
                    </div>

                    {!isNative() && (
                      <div className="reminder__note">
                        <Info className="reminder__note-icon" aria-hidden="true" />
                        <p>
                          Reminders are not available in the web version yet. The mobile app
                          notifies you a day before each birthday.
                        </p>
                      </div>
                    )}
                  </div>
                </Reveal>

                <Reveal as="section" id="calendar" className="section">
                  <div className="section-head">
                    <h2 className="section-title">Pick a day</h2>
                    <span className="section-meta">Days with a dot have birthdays</span>
                  </div>

                  <div ref={datePickerRef}>
                    <DatePicker
                      onDateSelect={handleDateSelect}
                      selectedDate={selectedDate}
                      contacts={contacts}
                    />
                  </div>
                </Reveal>

                <Reveal
                  as="section"
                  id="birthdays"
                  className="section"
                  aria-label="Birthdays on the selected date"
                >
                  <ContactList contacts={filteredContacts} selectedDate={selectedDate} />
                </Reveal>
              </>
            )}

            {contacts.length === 0 && (
              <Reveal
                as="section"
                className="section getting-started"
                aria-label="Getting started"
              >
                <div className="empty">
                  <span className="empty__icon">
                    <Cake aria-hidden="true" />
                  </span>
                  <h2 className="empty__title">No birthdays yet</h2>
                  <p className="empty__text">
                    Add the first one with a spreadsheet of names and dates.
                  </p>
                  <Button
                    label="Add birthdays"
                    href="#upload"
                    className="btn btn--primary"
                  />
                </div>

                <div className="steps-panel" id="how-it-works">
                  <h2 className="steps-panel__title">How it works</h2>
                  <ol className="steps">
                    {HOW_TO_STEPS.map((step, index) => (
                      <li key={step} className="step">
                        <span className="step__num" aria-hidden="true">
                          {index + 1}
                        </span>
                        <span className="step__text">{step}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              </Reveal>
            )}
          </div>
        </main>

        <footer className="site-footer">
          <div className="site-footer__inner">
            <span className="site-footer__brand">Birthday Tracker</span>
            <p className="site-footer__text">
              Upload a list, pick a day, celebrate. Your list stays on this device.
            </p>
          </div>
        </footer>
      </div>

      {showNotificationBanner && notificationStatus && (
        <div
          className={`toast ${notificationDenied ? 'toast--error' : 'toast--success'}`}
          role="status"
        >
          <span className="toast__icon">
            {notificationDenied ? (
              <BellOff aria-hidden="true" />
            ) : (
              <Check aria-hidden="true" />
            )}
          </span>
          <p className="toast__text">
            {notificationDenied
              ? 'Notification permission denied. Turn it on in your device settings to get birthday reminders.'
              : `${notificationStatus.scheduled} reminder${notificationStatus.scheduled !== 1 ? 's' : ''} scheduled. You'll be notified a day before each birthday at 9:00 AM.`}
          </p>
          <button
            type="button"
            aria-label="Dismiss notification message"
            onClick={() => setShowNotificationBanner(false)}
            className="toast__close"
          >
            <X aria-hidden="true" />
          </button>
        </div>
      )}
    </>
  );
}

export default App;
