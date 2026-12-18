export const dynamic = 'force-dynamic';
import { UgcComponent } from '@gitroom/frontend/components/tpc/ugc.component';
import { Metadata } from 'next';
export const metadata: Metadata = {
  title: 'UGC Avatar Video',
  description: '',
};
export default async function Index() {
  return <UgcComponent />;
}
