export const dynamic = 'force-dynamic';
import { GenerateComponent } from '@gitroom/frontend/components/tpc/generate.component';
import { Metadata } from 'next';
export const metadata: Metadata = {
  title: 'Generate with AI',
  description: '',
};
export default async function Index() {
  return <GenerateComponent />;
}
