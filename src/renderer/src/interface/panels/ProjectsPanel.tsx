import React, { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  FolderOpen,
  GitBranch,
  ChevronRight,
  ArrowLeft,
  Clock,
  Code
} from 'lucide-react'
import { listProjects, getProjectJournal } from '@renderer/infrastructure/api/projectsApi'
import { Project, JournalEntry } from '@renderer/domain/project'

export default function ProjectsPanel() {
  const [selectedProject, setSelectedProject] = useState<Project | null>(null)

  const { data: projects = [], isLoading } = useQuery<Project[]>({
    queryKey: ['projects'],
    queryFn: listProjects
  })

  if (isLoading) {
    return (
      <div className="h-full flex items-center justify-center text-jarvis-text-dim font-mono text-sm">
        Loading projects...
      </div>
    )
  }

  if (selectedProject) {
    return (
      <ProjectDetail
        project={selectedProject}
        onBack={() => setSelectedProject(null)}
      />
    )
  }

  return (
    <div className="absolute inset-0 overflow-y-auto px-6 py-6">
      <div className="max-w-4xl mx-auto">
        <h2 className="text-jarvis-text font-mono text-sm uppercase tracking-widest mb-6 opacity-50">
          Projects — {projects.length} registered
        </h2>

        <div className="grid grid-cols-1 gap-3">
          {projects.map((project) => (
            <ProjectCard
              key={project.id}
              project={project}
              onClick={() => setSelectedProject(project)}
            />
          ))}
        </div>
      </div>
    </div>
  )
}

function ProjectCard({
  project,
  onClick
}: Readonly<{
  project: Project
  onClick: () => void
}>) {
  return (
    <button
      onClick={onClick}
      className="
        w-full text-left group
        bg-jarvis-bg-surface border border-jarvis-bg-border rounded-xl
        hover:border-jarvis-accent/40 transition-all duration-150
        px-5 py-4
      "
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <FolderOpen size={14} className="text-jarvis-accent shrink-0" />
            <span className="text-jarvis-text font-mono text-sm font-medium truncate">
              {project.name}
            </span>
            <span
              className={`
              shrink-0 px-2 py-0.5 rounded-full text-xs font-mono border
              ${project.status === 'active'
                ? 'text-jarvis-green border-jarvis-green/30 bg-jarvis-green/10'
                : 'text-jarvis-text-dim border-jarvis-bg-border bg-jarvis-bg-elevated'
              }
            `}
            >
              {project.status}
            </span>
          </div>

          {project.description && (
            <p className="text-jarvis-text-dim text-xs leading-relaxed line-clamp-2 ml-5">
              {project.description}
            </p>
          )}

          {project.tech_stack && (
            <div className="flex items-center gap-1.5 mt-2 ml-5">
              <Code size={11} className="text-jarvis-text-dim" />
              <span className="text-jarvis-text-dim text-xs font-mono truncate">
                {project.tech_stack}
              </span>
            </div>
          )}
        </div>

        <ChevronRight
          size={16}
          className="text-jarvis-text-dim shrink-0 group-hover:text-jarvis-accent transition-colors mt-1"
        />
      </div>
    </button>
  )
}

function ProjectDetail({
  project,
  onBack
}: Readonly<{
  project: Project
  onBack: () => void
}>) {
  const { data: journal = [], isLoading } = useQuery<JournalEntry[]>({
    queryKey: ['journal', project.id],
    queryFn: () => getProjectJournal(project.id)
  })

  return (
    <div className="absolute inset-0 overflow-y-auto px-6 py-6">
      <div className="max-w-4xl mx-auto">
        <button
          onClick={onBack}
          className="flex items-center gap-2 text-jarvis-text-dim hover:text-jarvis-text text-sm mb-6 transition-colors"
        >
          <ArrowLeft size={14} />
          All projects
        </button>

        <div className="bg-jarvis-bg-surface border border-jarvis-bg-border rounded-xl px-6 py-5 mb-6">
          <div className="flex items-center gap-2 mb-2">
            <FolderOpen size={16} className="text-jarvis-accent" />
            <h1 className="text-jarvis-text font-mono text-base font-medium">
              {project.name}
            </h1>
            <span
              className={`
              px-2 py-0.5 rounded-full text-xs font-mono border
              ${project.status === 'active'
                ? 'text-jarvis-green border-jarvis-green/30 bg-jarvis-green/10'
                : 'text-jarvis-text-dim border-jarvis-bg-border'
              }
            `}
            >
              {project.status}
            </span>
          </div>

          {project.description && (
            <p className="text-jarvis-text-dim text-sm leading-relaxed mb-3">
              {project.description}
            </p>
          )}

          <div className="flex flex-wrap gap-4 text-xs font-mono text-jarvis-text-dim">
            {project.tech_stack && (
              <div className="flex items-center gap-1.5">
                <Code size={11} />
                {project.tech_stack}
              </div>
            )}
            {project.path && (
              <div className="flex items-center gap-1.5">
                <GitBranch size={11} />
                <span className="truncate max-w-xs">{project.path}</span>
              </div>
            )}
          </div>
        </div>

        <h2 className="text-jarvis-text-dim font-mono text-xs uppercase tracking-widest mb-3">
          Journal
        </h2>

        {isLoading && (
          <div className="text-jarvis-text-dim text-sm font-mono">
            Loading journal...
          </div>
        )}

        {!isLoading && journal.length === 0 && (
          <div className="text-jarvis-text-dim text-sm font-mono">
            No journal entries yet. Engineering tasks will appear here.
          </div>
        )}

        <div className="space-y-3">
          {journal.map((entry) => (
            <JournalCard key={entry.id} entry={entry} />
          ))}
        </div>
      </div>
    </div>
  )
}

function JournalCard({ entry }: Readonly<{ entry: JournalEntry }>) {
  const date = new Date(entry.created_at).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
  let statusColor = 'text-jarvis-amber border-jarvis-amber/30 bg-jarvis-amber/10'
  if (entry.status.includes('completed')) {
    statusColor = 'text-jarvis-green border-jarvis-green/30 bg-jarvis-green/10'
  } else if (entry.status.includes('failed')) {
    statusColor = 'text-jarvis-red border-jarvis-red/30 bg-jarvis-red/10'
  }

  return (
    <div className="bg-jarvis-bg-surface border border-jarvis-bg-border rounded-xl px-5 py-4">
      <div className="flex items-start justify-between gap-4 mb-2">
        <p className="text-jarvis-text text-sm leading-relaxed flex-1">
          {entry.summary}
        </p>
        <span className="shrink-0 flex items-center gap-1 text-xs text-jarvis-text-dim font-mono">
          <Clock size={11} />
          {date}
        </span>
      </div>

      <div className="flex items-center gap-3">
        <span
          className={`
          px-2 py-0.5 rounded-full text-xs font-mono border
          ${statusColor}
        `}
        >
          {entry.status}
        </span>

        {entry.next_steps && (
          <span className="text-jarvis-text-dim text-xs truncate">
            → {entry.next_steps}
          </span>
        )}
      </div>
    </div>
  )
}
