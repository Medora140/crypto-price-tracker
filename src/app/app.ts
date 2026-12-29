import { Component, OnDestroy, OnInit, signal } from '@angular/core';
import { BehaviorSubject, EMPTY, Subject, from, interval, merge, timer } from 'rxjs';

import { map, startWith, switchMap, takeUntil } from 'rxjs';
import { CurrencyPipe } from '@angular/common';

@Component({
  imports: [CurrencyPipe],
  selector: 'app-root',
  styleUrl: './app.scss',
  templateUrl: './app.html',
})
export class App implements OnInit, OnDestroy {
  price = signal(0);
  status = signal('Starting...');
  lastUpdated = signal('');
  isRunning = signal(true);

  private readonly running$ = new BehaviorSubject(true);
  private readonly manualRefresh$ = new Subject<void>();
  private readonly destroy$ = new Subject<void>();

  ngOnInit(): void {
    this.running$
      .pipe(
        switchMap((running) => {
          const scheduledRefreshes$ = running ? interval(5000).pipe(startWith(0)) : EMPTY;

          return merge(scheduledRefreshes$, this.manualRefresh$);
        }),
        switchMap(() => {
          this.status.set('Refreshing....');
          return timer(500).pipe(map(() => 60000 + Math.random() * 5000));
        }),
        takeUntil(this.destroy$),
      )
      .subscribe((newPrice) => {
        this.price.set(newPrice);
        this.status.set(this.isRunning() ? 'Polling every 5 seconds' : 'Paused');
        this.lastUpdated.set(new Date().toLocaleTimeString());
      });
  }

  togglePolling(): void {
    const nextState = !this.isRunning();
    this.isRunning.set(nextState);
    this.running$.next(nextState);
    this.status.set(nextState ? 'Resuming...' : 'Paused');
  }

  refreshNow(): void {
    this.manualRefresh$.next();
  }
  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
