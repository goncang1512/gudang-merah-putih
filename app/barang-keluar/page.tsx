import TransactionPage, {type Params} from '../../components/TransactionPage';

export default function Page({searchParams}: {searchParams: Promise<Params>}) {
  return <TransactionPage type="KELUAR" searchParams={searchParams}/>;
}
