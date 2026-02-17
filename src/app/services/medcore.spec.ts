import { TestBed } from '@angular/core/testing';

import { Medcore } from './medcore';

describe('Medcore', () => {
  let service: Medcore;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(Medcore);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
