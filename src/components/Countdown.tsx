import { useContext, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import type { TotpResult } from '../lib/totp';
import { LanguageContext } from '../context/LanguageContext';

export function countdownPhase(seconds: number) {
  if (seconds <= 5) return 'urgent';
  if (seconds <= 10) return 'warning';
  return 'normal';
}

interface CountdownProps {
  otp: TotpResult;
  id: string;
  bar?: boolean;
}

export function Countdown(props: CountdownProps) {
  const { period, counter } = props.otp;
  return <Cycle key={period + ':' + counter} {...props} />;
}

function Cycle({ otp, id, bar }: CountdownProps) {
  const t = useContext(LanguageContext);
  // Keep the animation anchored to the same instant throughout this period.
  const [delay] = useState(() => otp.counter * otp.period - Date.now() / 1000);
  const timing = { animationDuration: otp.period + 's', animationDelay: delay + 's' };
  const phase = countdownPhase(otp.remainingSeconds);
  if (bar) {
    return (
      <div data-testid={'totp-bar-' + id} className={'countdown-bar ' + phase} aria-hidden="true">
        <div style={{ ...timing, transform: 'scaleX(' + otp.progress + ')' }} />
      </div>
    );
  }
  return (
    <span data-testid={'totp-ring-' + id} className={'countdown ' + phase}
      title={t.card.remainingTitle(otp.remainingSeconds)}>
      <svg viewBox="0 0 36 36" aria-hidden="true">
        <circle cx="18" cy="18" r="15" stroke="var(--line)" />
        <circle cx="18" cy="18" r="15" stroke="currentColor" pathLength="100" strokeLinecap="round"
          strokeDasharray="100" strokeDashoffset={100 * (1 - otp.progress)} style={timing} />
      </svg>
      {otp.remainingSeconds}
    </span>
  );
}

export function NextCode({ code }: { code: string }) {
  const t = useContext(LanguageContext);
  if (!code) return null;
  return (
    <span title={t.card.nextCodeTitle} className="next-code">
      <ArrowRight size={13} aria-hidden="true" />
      <span className="sr-only">{t.card.nextCodeTitle} </span>{code}
    </span>
  );
}
