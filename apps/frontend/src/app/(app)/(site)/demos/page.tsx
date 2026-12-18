export const dynamic = 'force-dynamic';
import { DemosComponent } from '@gitroom/frontend/components/tpc/demos.component';
import { Metadata } from 'next';
export const metadata: Metadata = {
  title: 'Product Demos',
  description: '',
};
export default async function Index() {
  return <DemosComponent />;
}
