import Link from 'next/link';

import {PAGE_SIZE} from '../lib/utils';
export {PAGE_SIZE};
export const pageOf = (p?: string) => Math.max(1, Number(p) || 1);

export default function Pager({page, total, params}: {page: number; total: number; params: Record<string, string | undefined>}) {
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const keep = Object.fromEntries(Object.entries(params).filter(([k, v]) => v && k !== 'page')) as Record<string, string>;
  const href = (p: number) => '?' + new URLSearchParams({...keep, page: String(p)});
  return <div className="pager">
    <span>{total} data · halaman {page} dari {pages}</span>
    <span>{page > 1 && <Link href={href(page - 1)}>← Sebelumnya</Link>}{page < pages && <Link href={href(page + 1)}>Berikutnya →</Link>}</span>
  </div>;
}
