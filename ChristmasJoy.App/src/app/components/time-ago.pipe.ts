import { Pipe, PipeTransform } from '@angular/core';

/**
 * Relative time ("5 minutes ago"), using the same thresholds as moment's fromNow().
 * Replaces the amTimeAgo pipe from the abandoned angular2-moment package.
 */
@Pipe({
  name: 'amTimeAgo',
  standalone: false,
  pure: false
})
export class TimeAgoPipe implements PipeTransform {
  transform(value: Date | string | number | null | undefined): string {
    if (value === null || value === undefined || value === '') {
      return '';
    }
    const time = new Date(value).getTime();
    if (isNaN(time)) {
      return '';
    }

    const diffSec = (Date.now() - time) / 1000;
    const future = diffSec < 0;
    const s = Math.abs(diffSec);
    const m = s / 60, h = m / 60, d = h / 24;

    let text: string;
    if (s < 45) text = 'a few seconds';
    else if (s < 90) text = 'a minute';
    else if (m < 45) text = `${Math.round(m)} minutes`;
    else if (m < 90) text = 'an hour';
    else if (h < 22) text = `${Math.round(h)} hours`;
    else if (h < 36) text = 'a day';
    else if (d < 26) text = `${Math.round(d)} days`;
    else if (d < 45) text = 'a month';
    else if (d < 320) text = `${Math.round(d / 30.4)} months`;
    else if (d < 548) text = 'a year';
    else text = `${Math.round(d / 365)} years`;

    return future ? `in ${text}` : `${text} ago`;
  }
}
