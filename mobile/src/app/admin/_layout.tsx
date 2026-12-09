import { TabsFor } from '@/components/TabsFor';

export default function AdminLayout() {
  return (
    <TabsFor
      role="admin"
      tabs={[
        { name: 'index', title: 'dashboard', icon: 'stats-chart-outline' },
        { name: 'users', title: 'users', icon: 'people-outline' },
        { name: 'profile', title: 'account', icon: 'person-outline' },
      ]}
    />
  );
}
