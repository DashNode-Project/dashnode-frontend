type WorkspaceRole = 'admin' | 'manager' | 'developer';

export type ProjectTabSegment =
  | 'resumen'
  | 'equipo'
  | 'tareas'
  | 'diseno-historias'
  | 'sprints'
  | 'reuniones'
  | 'issues'
  | 'conocimiento'
  | 'devops'
  | 'marketing'
  | 'metricas-ia';

export interface ProjectWorkspaceTab {
  segment: ProjectTabSegment;
  label: string;
  roles: WorkspaceRole[];
  implemented: boolean;
}

export const PROJECT_WORKSPACE_TABS: ProjectWorkspaceTab[] = [
  {
    segment: 'resumen',
    label: 'Resumen',
    roles: ['admin', 'manager', 'developer'],
    implemented: true,
  },
  {
    segment: 'equipo',
    label: 'Equipo',
    roles: ['admin', 'manager', 'developer'],
    implemented: true,
  },
  {
    segment: 'tareas',
    label: 'Tareas',
    roles: ['admin', 'manager', 'developer'],
    implemented: true,
  },
  {
    segment: 'diseno-historias',
    label: 'Diseño a historias',
    roles: ['admin', 'manager', 'developer'],
    implemented: true,
  },
  {
    segment: 'sprints',
    label: 'Sprints',
    roles: ['admin', 'manager', 'developer'],
    implemented: true,
  },
  {
    segment: 'reuniones',
    label: 'Reuniones',
    roles: ['admin', 'manager', 'developer'],
    implemented: true,
  },
  {
    segment: 'issues',
    label: 'Issues',
    roles: ['admin', 'manager', 'developer'],
    implemented: true,
  },
  {
    segment: 'conocimiento',
    label: 'Conocimiento',
    roles: ['admin', 'manager', 'developer'],
    implemented: true,
  },
  {
    segment: 'devops',
    label: 'DevOps',
    roles: ['admin', 'manager', 'developer'],
    implemented: true,
  },
  {
    segment: 'marketing',
    label: 'Marketing',
    roles: ['admin', 'manager', 'developer'],
    implemented: true,
  },
  {
    segment: 'metricas-ia',
    label: 'Métricas de IA',
    roles: ['admin', 'manager'],
    implemented: true,
  },
];

export function visibleProjectTabs(role: WorkspaceRole): ProjectWorkspaceTab[] {
  return PROJECT_WORKSPACE_TABS.filter((tab) => tab.roles.includes(role));
}
