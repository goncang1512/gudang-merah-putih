'use client';
// SRS §4.3: laporan dicetak langsung dari browser
export default function PrintButton() {
  return <button type="button" className="btn btn-secondary no-print" onClick={() => window.print()}>Cetak</button>;
}
