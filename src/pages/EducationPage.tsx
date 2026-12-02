import React, { useEffect, useState } from 'react';
import { ExternalLink, Pencil, Plus, Save, Trash2 } from 'lucide-react';
import { apiRequest } from '../api/client.ts';
import {
  ConfirmDialog,
  Modal,
  SectionHeader,
  inputClass,
  labelClass,
  primaryBtnClass,
  secondaryBtnClass,
} from '../components/ScrapbookUI.tsx';
import type {
  EducationProject,
  EducationSkill,
  EducationSubject,
  EducationTimelineItem,
} from '../types.ts';

interface EducationPayload {
  summary: {
    college: string;
    course_degree: string;
    current_semester: string;
    dream_career: string;
    internship_goals: string;
  };
  timeline: EducationTimelineItem[];
  subjects: EducationSubject[];
  skills: EducationSkill[];
  projects: EducationProject[];
}

export function EducationPage({
  onToast,
}: {
  onToast: (msg: string, type?: 'success' | 'error') => void;
}) {
  const [data, setData] = useState<EducationPayload | null>(null);
  const [editingSummary, setEditingSummary] = useState(false);
  const [summaryForm, setSummaryForm] = useState<EducationPayload['summary']>({
    college: '',
    course_degree: '',
    current_semester: '',
    dream_career: '',
    internship_goals: '',
  });

  // Modals
  const [timelineModal, setTimelineModal] = useState<{ open: boolean; item?: EducationTimelineItem }>({ open: false });
  const [subjectModal, setSubjectModal] = useState<{ open: boolean; item?: EducationSubject }>({ open: false });
  const [skillModal, setSkillModal] = useState<{ open: boolean; item?: EducationSkill }>({ open: false });
  const [projectModal, setProjectModal] = useState<{ open: boolean; item?: EducationProject }>({ open: false });

  const [confirmDelete, setConfirmDelete] = useState<{ kind: string; id: number; label: string } | null>(null);

  const load = async () => {
    try {
      const res = await apiRequest<EducationPayload>('/api/education');
      setData(res);
      setSummaryForm(res.summary);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Failed to load education.', 'error');
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const saveSummary = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/education/summary', {
        method: 'PUT',
        body: JSON.stringify(summaryForm),
      });
      setEditingSummary(false);
      onToast('Education & career goals updated.');
      void load();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Could not save summary.', 'error');
    }
  };

  const handleDelete = async () => {
    if (!confirmDelete) return;
    try {
      await apiRequest(`/api/education/${confirmDelete.kind}/${confirmDelete.id}`, {
        method: 'DELETE',
      });
      onToast(`Removed "${confirmDelete.label}".`);
      setConfirmDelete(null);
      void load();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Could not delete item.', 'error');
    }
  };

  if (!data) return <div className="h-72 bg-linen rounded-2xl animate-pulse" />;

  return (
    <div className="space-y-12">
      <SectionHeader
        kicker="Academic & Professional Journey"
        title="My Education & Career"
        subtitle="Tracking what I study, what I am building, skills I am growing, and the work I dream of doing."
        action={
          <button
            type="button"
            onClick={() => setEditingSummary(!editingSummary)}
            className={secondaryBtnClass}
          >
            <Pencil className="w-4 h-4" />
            <span>{editingSummary ? 'Close Editor' : 'Edit Overview'}</span>
          </button>
        }
      />

      {/* Current Overview & Career Dreams */}
      {editingSummary ? (
        <form onSubmit={saveSummary} className="bg-ivory border border-sand rounded-2xl p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className={labelClass}>College</label>
              <input
                type="text"
                value={summaryForm.college}
                onChange={(e) => setSummaryForm({ ...summaryForm, college: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Degree &amp; Specialization</label>
              <input
                type="text"
                value={summaryForm.course_degree}
                onChange={(e) => setSummaryForm({ ...summaryForm, course_degree: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Current Semester / Year</label>
              <input
                type="text"
                value={summaryForm.current_semester}
                onChange={(e) => setSummaryForm({ ...summaryForm, current_semester: e.target.value })}
                className={inputClass}
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Internship Goals</label>
              <textarea
                rows={2}
                value={summaryForm.internship_goals}
                onChange={(e) => setSummaryForm({ ...summaryForm, internship_goals: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Dream Career</label>
              <textarea
                rows={2}
                value={summaryForm.dream_career}
                onChange={(e) => setSummaryForm({ ...summaryForm, dream_career: e.target.value })}
                className={inputClass}
              />
            </div>
          </div>
          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => setEditingSummary(false)} className={secondaryBtnClass}>
              Cancel
            </button>
            <button type="submit" className={primaryBtnClass}>
              <Save className="w-4 h-4" />
              <span>Save Overview</span>
            </button>
          </div>
        </form>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-ivory border border-sand rounded-2xl p-6 space-y-3">
            <p className="text-xs font-medium text-rose-deep">Current Studies</p>
            <h2 className="font-display text-2xl font-semibold text-espresso">
              {data.summary.course_degree || 'Add your degree'}
            </h2>
            <p className="text-sm text-cocoa">
              {data.summary.college} <span aria-hidden="true">·</span> {data.summary.current_semester}
            </p>
          </div>
          <div className="bg-linen/70 border border-sand rounded-2xl p-6 space-y-3">
            <p className="text-xs font-medium text-rose-deep">Career &amp; Internship Vision</p>
            <p className="text-sm font-medium text-espresso">{data.summary.dream_career || 'Set your dream career'}</p>
            <p className="text-xs text-cocoa">
              Internship goal: {data.summary.internship_goals || 'Not added yet'}
            </p>
          </div>
        </div>
      )}

      {/* Visual Education Timeline */}
      <section>
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-display text-3xl font-semibold text-espresso">Education Timeline</h2>
          <button
            type="button"
            onClick={() => setTimelineModal({ open: true })}
            className={secondaryBtnClass}
          >
            <Plus className="w-4 h-4" />
            <span>Add Milestone</span>
          </button>
        </div>

        <div className="relative pl-6 space-y-5 before:content-[''] before:absolute before:left-2 before:top-2 before:bottom-2 before:w-px before:bg-sand">
          {data.timeline.map((item) => (
            <div key={item.id} className="relative bg-ivory border border-sand rounded-xl p-5">
              <span
                aria-hidden="true"
                className="w-3 h-3 rounded-full bg-rose border-2 border-ivory absolute -left-[22px] top-6"
              />
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-medium text-rose-deep tabular-nums">{item.period}</p>
                  <h3 className="font-display text-2xl font-semibold text-espresso mt-0.5">
                    {item.title}
                  </h3>
                  <p className="text-xs text-cocoa mt-0.5">{item.institution}</p>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setTimelineModal({ open: true, item })}
                    aria-label={`Edit ${item.title}`}
                    className="p-2 rounded-lg text-cocoa hover:text-espresso hover:bg-linen cursor-pointer"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete({ kind: 'timeline', id: item.id, label: item.title })}
                    aria-label={`Delete ${item.title}`}
                    className="p-2 rounded-lg text-cocoa hover:text-rose-deep hover:bg-blush/40 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
              {item.description && (
                <p className="text-sm text-cocoa mt-2.5 leading-relaxed">{item.description}</p>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Subjects & Skills */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-2xl font-semibold text-espresso">Subjects I’m Studying</h2>
            <button
              type="button"
              onClick={() => setSubjectModal({ open: true })}
              className={secondaryBtnClass}
            >
              <Plus className="w-4 h-4" />
              <span>Add Subject</span>
            </button>
          </div>
          <div className="space-y-3">
            {data.subjects.map((sub) => (
              <div key={sub.id} className="bg-ivory border border-sand rounded-xl p-4 flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs text-cocoa">
                    {sub.semester || 'Current'} <span aria-hidden="true">·</span> {sub.status}
                  </p>
                  <h3 className="text-base font-semibold text-espresso mt-0.5">{sub.name}</h3>
                  {sub.notes && <p className="text-xs text-cocoa mt-1.5 leading-relaxed">{sub.notes}</p>}
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => setSubjectModal({ open: true, item: sub })}
                    className="p-1.5 rounded-lg text-cocoa hover:text-espresso hover:bg-linen cursor-pointer"
                    aria-label={`Edit ${sub.name}`}
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete({ kind: 'subjects', id: sub.id, label: sub.name })}
                    className="p-1.5 rounded-lg text-cocoa hover:text-rose-deep hover:bg-blush/40 cursor-pointer"
                    aria-label={`Delete ${sub.name}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-2xl font-semibold text-espresso">
              Skills &amp; Languages
            </h2>
            <button
              type="button"
              onClick={() => setSkillModal({ open: true })}
              className={secondaryBtnClass}
            >
              <Plus className="w-4 h-4" />
              <span>Add Skill</span>
            </button>
          </div>
          <div className="space-y-3">
            {data.skills.map((skill) => (
              <div key={skill.id} className="bg-ivory border border-sand rounded-xl p-4 flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs text-cocoa">
                    {skill.category} <span aria-hidden="true">·</span> {skill.level}
                  </p>
                  <h3 className="text-base font-semibold text-espresso mt-0.5">{skill.name}</h3>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => setSkillModal({ open: true, item: skill })}
                    className="p-1.5 rounded-lg text-cocoa hover:text-espresso hover:bg-linen cursor-pointer"
                    aria-label={`Edit ${skill.name}`}
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete({ kind: 'skills', id: skill.id, label: skill.name })}
                    className="p-1.5 rounded-lg text-cocoa hover:text-rose-deep hover:bg-blush/40 cursor-pointer"
                    aria-label={`Delete ${skill.name}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Projects & Certifications */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-3xl font-semibold text-espresso">
            Projects &amp; Certifications
          </h2>
          <button
            type="button"
            onClick={() => setProjectModal({ open: true })}
            className={primaryBtnClass}
          >
            <Plus className="w-4 h-4" />
            <span>Add Project or Cert</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {data.projects.map((proj) => (
            <div key={proj.id} className="bg-ivory border border-sand rounded-2xl p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <p className="text-xs font-medium text-rose-deep">
                    {proj.type} {proj.date_label && `· ${proj.date_label}`}
                  </p>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setProjectModal({ open: true, item: proj })}
                      className="p-1.5 rounded-lg text-cocoa hover:text-espresso hover:bg-linen cursor-pointer"
                      aria-label={`Edit ${proj.title}`}
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete({ kind: 'projects', id: proj.id, label: proj.title })}
                      className="p-1.5 rounded-lg text-cocoa hover:text-rose-deep hover:bg-blush/40 cursor-pointer"
                      aria-label={`Delete ${proj.title}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <h3 className="font-display text-2xl font-semibold text-espresso mt-1">{proj.title}</h3>
                {proj.tech_or_issuer && (
                  <p className="text-xs text-cocoa mt-1">{proj.tech_or_issuer}</p>
                )}
                {proj.description && (
                  <p className="text-sm text-cocoa mt-3 leading-relaxed">{proj.description}</p>
                )}
              </div>
              {proj.link_url && (
                <a
                  href={proj.link_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-deep hover:underline mt-4"
                >
                  <span>View link</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Modals */}
      <TimelineModal
        open={timelineModal.open}
        initial={timelineModal.item}
        onClose={() => setTimelineModal({ open: false })}
        onSaved={() => {
          setTimelineModal({ open: false });
          void load();
          onToast('Timeline milestone saved.');
        }}
        onError={(m) => onToast(m, 'error')}
      />
      <SubjectModal
        open={subjectModal.open}
        initial={subjectModal.item}
        onClose={() => setSubjectModal({ open: false })}
        onSaved={() => {
          setSubjectModal({ open: false });
          void load();
          onToast('Subject saved.');
        }}
        onError={(m) => onToast(m, 'error')}
      />
      <SkillModal
        open={skillModal.open}
        initial={skillModal.item}
        onClose={() => setSkillModal({ open: false })}
        onSaved={() => {
          setSkillModal({ open: false });
          void load();
          onToast('Skill saved.');
        }}
        onError={(m) => onToast(m, 'error')}
      />
      <ProjectModal
        open={projectModal.open}
        initial={projectModal.item}
        onClose={() => setProjectModal({ open: false })}
        onSaved={() => {
          setProjectModal({ open: false });
          void load();
          onToast('Project saved.');
        }}
        onError={(m) => onToast(m, 'error')}
      />

      <ConfirmDialog
        open={Boolean(confirmDelete)}
        title="Remove entry?"
        message={`Are you sure you want to delete "${confirmDelete?.label}"?`}
        onCancel={() => setConfirmDelete(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}

function TimelineModal({
  open,
  initial,
  onClose,
  onSaved,
  onError,
}: {
  open: boolean;
  initial?: EducationTimelineItem;
  onClose: () => void;
  onSaved: () => void;
  onError: (msg: string) => void;
}) {
  const [period, setPeriod] = useState('');
  const [title, setTitle] = useState('');
  const [institution, setInstitution] = useState('');
  const [description, setDescription] = useState('');

  useEffect(() => {
    setPeriod(initial?.period || '');
    setTitle(initial?.title || '');
    setInstitution(initial?.institution || '');
    setDescription(initial?.description || '');
  }, [initial, open]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const path = initial ? `/api/education/timeline/${initial.id}` : '/api/education/timeline';
      await apiRequest(path, {
        method: initial ? 'PUT' : 'POST',
        body: JSON.stringify({ period, title, institution, description }),
      });
      onSaved();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Save failed.');
    }
  };

  return (
    <Modal open={open} title={initial ? 'Edit Timeline Milestone' : 'Add Timeline Milestone'} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className={labelClass}>Time Period *</label>
          <input type="text" value={period} onChange={(e) => setPeriod(e.target.value)} className={inputClass} placeholder="e.g. 2024 – 2028" required />
        </div>
        <div>
          <label className={labelClass}>Title / Degree *</label>
          <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} className={inputClass} required />
        </div>
        <div>
          <label className={labelClass}>College / Institution</label>
          <input type="text" value={institution} onChange={(e) => setInstitution(e.target.value)} className={inputClass} />
        </div>
        <div>
          <label className={labelClass}>Notes</label>
          <textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} className={inputClass} />
        </div>
        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={onClose} className={secondaryBtnClass}>Cancel</button>
          <button type="submit" className={primaryBtnClass}>Save Milestone</button>
        </div>
      </form>
    </Modal>
  );
}

function SubjectModal({
  open,
  initial,
  onClose,
  onSaved,
  onError,
}: {
  open: boolean;
  initial?: EducationSubject;
  onClose: () => void;
  onSaved: () => void;
  onError: (msg: string) => void;
}) {
  const [name, setName] = useState('');
  const [semester, setSemester] = useState('');
  const [status, setStatus] = useState('Studying');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    setName(initial?.name || '');
    setSemester(initial?.semester || '');
    setStatus(initial?.status || 'Studying');
    setNotes(initial?.notes || '');
  }, [initial, open]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const path = initial ? `/api/education/subjects/${initial.id}` : '/api/education/subjects';
      await apiRequest(path, {
        method: initial ? 'PUT' : 'POST',
        body: JSON.stringify({ name, semester, status, notes }),
      });
      onSaved();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Save failed.');
    }
  };

  return (
    <Modal open={open} title={initial ? 'Edit Subject' : 'Add Subject'} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className={labelClass}>Subject Name *</label>
          <input type="text" value={name} onChange={(e) => setName(e.target.value)} className={inputClass} required />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={labelClass}>Semester</label>
            <input type="text" value={semester} onChange={(e) => setSemester(e.target.value)} className={inputClass} placeholder="e.g. Semester 5" />
          </div>
          <div>
            <label className={labelClass}>Status</label>
            <select value={status} onChange={(e) => setStatus(e.target.value)} className={inputClass}>
              <option value="Studying">Studying</option>
              <option value="Completed">Completed</option>
              <option value="Upcoming">Upcoming</option>
            </select>
          </div>
        </div>
        <div>
          <label className={labelClass}>Notes</label>
          <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} className={inputClass} />
        </div>
        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={onClose} className={secondaryBtnClass}>Cancel</button>
          <button type="submit" className={primaryBtnClass}>Save Subject</button>
        </div>
      </form>
    </Modal>
  );
}

function SkillModal({
  open,
  initial,
  onClose,
  onSaved,
  onError,
}: {
  open: boolean;
  initial?: EducationSkill;
  onClose: () => void;
  onSaved: () => void;
  onError: (msg: string) => void;
}) {
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Programming Languages');
  const [level, setLevel] = useState('Learning');

  useEffect(() => {
    setName(initial?.name || '');
    setCategory(initial?.category || 'Programming Languages');
    setLevel(initial?.level || 'Learning');
  }, [initial, open]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const path = initial ? `/api/education/skills/${initial.id}` : '/api/education/skills';
      await apiRequest(path, {
        method: initial ? 'PUT' : 'POST',
        body: JSON.stringify({ name, category, level }),
      });
      onSaved();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Save failed.');
    }
  };

  return (
    <Modal open={open} title={initial ? 'Edit Skill' : 'Add Skill'} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className={labelClass}>Skill or Language *</label>
          <input type="text" value={name} onChange={(e) => setName(e.target.value)} className={inputClass} required />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={labelClass}>Category</label>
            <select value={category} onChange={(e) => setCategory(e.target.value)} className={inputClass}>
              <option value="Programming Languages">Programming Languages</option>
              <option value="Technical Skills">Technical Skills</option>
              <option value="Design">Design</option>
              <option value="Soft Skills">Soft Skills</option>
            </select>
          </div>
          <div>
            <label className={labelClass}>Stage</label>
            <select value={level} onChange={(e) => setLevel(e.target.value)} className={inputClass}>
              <option value="Learning">Learning</option>
              <option value="Growing">Growing</option>
              <option value="Comfortable">Comfortable</option>
              <option value="Confident">Confident</option>
            </select>
          </div>
        </div>
        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={onClose} className={secondaryBtnClass}>Cancel</button>
          <button type="submit" className={primaryBtnClass}>Save Skill</button>
        </div>
      </form>
    </Modal>
  );
}

function ProjectModal({
  open,
  initial,
  onClose,
  onSaved,
  onError,
}: {
  open: boolean;
  initial?: EducationProject;
  onClose: () => void;
  onSaved: () => void;
  onError: (msg: string) => void;
}) {
  const [title, setTitle] = useState('');
  const [type, setType] = useState('Project');
  const [techOrIssuer, setTechOrIssuer] = useState('');
  const [dateLabel, setDateLabel] = useState('');
  const [description, setDescription] = useState('');
  const [linkUrl, setLinkUrl] = useState('');

  useEffect(() => {
    setTitle(initial?.title || '');
    setType(initial?.type || 'Project');
    setTechOrIssuer(initial?.tech_or_issuer || '');
    setDateLabel(initial?.date_label || '');
    setDescription(initial?.description || '');
    setLinkUrl(initial?.link_url || '');
  }, [initial, open]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const path = initial ? `/api/education/projects/${initial.id}` : '/api/education/projects';
      await apiRequest(path, {
        method: initial ? 'PUT' : 'POST',
        body: JSON.stringify({
          title,
          type,
          tech_or_issuer: techOrIssuer,
          date_label: dateLabel,
          description,
          link_url: linkUrl,
        }),
      });
      onSaved();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Save failed.');
    }
  };

  return (
    <Modal open={open} title={initial ? 'Edit Project / Certification' : 'Add Project or Certification'} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className={labelClass}>Title *</label>
          <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} className={inputClass} required />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={labelClass}>Type</label>
            <select value={type} onChange={(e) => setType(e.target.value)} className={inputClass}>
              <option value="Project">Project</option>
              <option value="Certification">Certification</option>
            </select>
          </div>
          <div>
            <label className={labelClass}>Date</label>
            <input type="text" value={dateLabel} onChange={(e) => setDateLabel(e.target.value)} className={inputClass} placeholder="e.g. Dec 2026" />
          </div>
        </div>
        <div>
          <label className={labelClass}>Tools Used or Issuing Organization</label>
          <input type="text" value={techOrIssuer} onChange={(e) => setTechOrIssuer(e.target.value)} className={inputClass} />
        </div>
        <div>
          <label className={labelClass}>Description</label>
          <textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} className={inputClass} />
        </div>
        <div>
          <label className={labelClass}>Link URL (optional)</label>
          <input type="url" value={linkUrl} onChange={(e) => setLinkUrl(e.target.value)} className={inputClass} placeholder="https://..." />
        </div>
        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={onClose} className={secondaryBtnClass}>Cancel</button>
          <button type="submit" className={primaryBtnClass}>Save</button>
        </div>
      </form>
    </Modal>
  );
}
