'use client';

import { Notfound } from './components/notfound';

export default function RiderNotFound() {
  return (
    <Notfound
      homeHref="/"
      trackHref="/"
      helpHref="mailto:rider-support@barwaqt.com"
      searchPlaceholder="Search orders or deliveries..."
    />
  );
}
