// Sidebar navigation. Add a page: create the route (under AppLayout in router/index.js)
// and add an entry here with `to: { name }`. Entries without `to` render as disabled "Soon" items.
export const NAV_SECTIONS = [
  {
    label: 'Production',
    items: [{ label: 'Production orders', icon: 'orders', to: { name: 'dashboard' } }],
  },
  {
    label: 'Coming soon',
    items: [
      { label: 'Inventory', icon: 'inventory' },
      { label: 'Scheduling', icon: 'schedule' },
      { label: 'Reports', icon: 'reports' },
    ],
  },
];
