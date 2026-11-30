import TransactionPage, {type Params} from '../../components/TransactionPage';

export default function Page({searchParams}: {searchParams: Promise<Params>}) {
  return <TransactionPage type="MASUK" searchParams={searchParams}/>;
}
