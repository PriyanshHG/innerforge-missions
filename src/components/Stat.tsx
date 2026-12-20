import { Icon, type IconName } from './Icon';

export type StatTone = 'accent' | 'good' | 'warn' | 'neutral';

interface StatProps {
  value: string | number;
  label: string;
  hint?: string;
  icon?: IconName;
  tone?: StatTone;
  textValue?: boolean;
}

/** Summary tile. Keeps <b> before <span> so screen readers and tests read "value + label". */
export function Stat({ value, label, hint, icon, tone = 'accent', textValue }: StatProps) {
  return (
    <div className={`stat${textValue ? ' text-value' : ''}${tone === 'good' ? ' tone-good' : ''}${tone === 'warn' ? ' tone-warn' : ''}`}>
      {icon && <span className={`stat-icon ${tone}`}><Icon name={icon} /></span>}
      <div className="stat-copy">
        <b>{value}</b>
        <span>{label}</span>
        {hint && <em>{hint}</em>}
      </div>
    </div>
  );
}
