import { Suspense } from 'react';
import { ProfileView } from '@/components/ProfileView';

export default function ProfilePage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm">Loading...</div>}>
      <ProfileView />
    </Suspense>
  );
}
