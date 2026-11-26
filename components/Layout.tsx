import {ReactNode} from 'react';
import Sidebar from './Sidebar';
import Topbar from './Topbar';
import {requireUser} from '../lib/auth';

export default async function Layout({children, title}: {children: ReactNode; title: string}) {
  const user = await requireUser();
  return <div className="shell"><Sidebar role={user.role}/><main className="main"><Topbar title={title} user={{name: user.name, role: user.role}}/>{children}</main></div>;
}
