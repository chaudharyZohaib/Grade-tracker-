import { useMemo, useRef, useState } from 'react';
import {
  Brain,
  CheckCircle2,
  GraduationCap,
  LineChart,
  Plus,
  Search,
  Sparkles,
  Trash2,
  TreePine,
  Trophy,
  XCircle
} from 'lucide-react';

class BSTNode {
  constructor(student) {
    this.student = student;
    this.left = null;
    this.right = null;
  }
}

class BST {
  constructor() {
    this.root = null;
  }

  insert(student) {
    const node = new BSTNode(student);
    if (!this.root) {
      this.root = node;
      return;
    }

    let current = this.root;
    while (current) {
      const comparison = student.name.toLowerCase().localeCompare(current.student.name.toLowerCase());
      if (comparison < 0) {
        if (!current.left) {
          current.left = node;
          return;
        }
        current = current.left;
      } else {
        if (!current.right) {
          current.right = node;
          return;
        }
        current = current.right;
      }
    }
  }

  search(name) {
    let current = this.root;
    const target = name.toLowerCase();

    while (current) {
      const comparison = target.localeCompare(current.student.name.toLowerCase());
      if (comparison === 0) return current.student;
      current = comparison < 0 ? current.left : current.right;
    }

    return null;
  }

  inOrder(node = this.root, result = []) {
    if (!node) return result;
    this.inOrder(node.left, result);
    result.push(node.student);
    this.inOrder(node.right, result);
    return result;
  }

  delete(name) {
    this.root = this.#deleteNode(this.root, name);
  }

  #deleteNode(node, name) {
    if (!node) return null;

    const comparison = name.toLowerCase().localeCompare(node.student.name.toLowerCase());

    if (comparison < 0) {
      node.left = this.#deleteNode(node.left, name);
    } else if (comparison > 0) {
      node.right = this.#deleteNode(node.right, name);
    } else {
      if (!node.left) return node.right;
      if (!node.right) return node.left;

      let successor = node.right;
      while (successor.left) successor = successor.left;
      node.student = successor.student;
      node.right = this.#deleteNode(node.right, successor.student.name);
    }

    return node;
  }
}

const SUBJECTS = ['Math', 'Science', 'English', 'History', 'Computer Science'];
const emptyGrades = Object.fromEntries(SUBJECTS.map((subject) => [subject, '']));

function averageGrade(grades) {
  const values = Object.values(grades).map(Number).filter((value) => Number.isFinite(value));
  if (!values.length) return 0;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function getLetter(score) {
  if (score >= 90) return { letter: 'A', label: 'Excellent', className: 'grade-a' };
  if (score >= 80) return { letter: 'B', label: 'Strong', className: 'grade-b' };
  if (score >= 70) return { letter: 'C', label: 'Fair', className: 'grade-c' };
  if (score >= 60) return { letter: 'D', label: 'At Risk', className: 'grade-d' };
  return { letter: 'F', label: 'Needs Focus', className: 'grade-f' };
}

function getClassRank(students, studentName) {
  const sorted = [...students].sort((a, b) => averageGrade(b.grades) - averageGrade(a.grades));
  return sorted.findIndex((student) => student.name === studentName) + 1;
}

function validateGrades(grades) {
  const parsed = {};

  for (const [subject, rawValue] of Object.entries(grades)) {
    if (rawValue === '') continue;
    const value = Number(rawValue);
    if (!Number.isFinite(value) || value < 0 || value > 100) {
      return { error: `${subject} must be between 0 and 100.` };
    }
    parsed[subject] = value;
  }

  if (!Object.keys(parsed).length) {
    return { error: 'Add at least one subject grade.' };
  }

  return { grades: parsed };
}

export default function App() {
  const bstRef = useRef(new BST());
  const [students, setStudents] = useState([]);
  const [form, setForm] = useState({ name: '', grades: emptyGrades });
  const [activeTab, setActiveTab] = useState('add');
  const [searchName, setSearchName] = useState('');
  const [searchResult, setSearchResult] = useState(null);
  const [searchDone, setSearchDone] = useState(false);
  const [aiTips, setAiTips] = useState({});
  const [loadingAI, setLoadingAI] = useState({});
  const [notification, setNotification] = useState(null);

  const classAverage = useMemo(() => {
    if (!students.length) return 0;
    return students.reduce((sum, student) => sum + averageGrade(student.grades), 0) / students.length;
  }, [students]);

  const topStudent = useMemo(() => {
    if (!students.length) return null;
    return [...students].sort((a, b) => averageGrade(b.grades) - averageGrade(a.grades))[0];
  }, [students]);

  const refreshStudents = () => {
    setStudents([...bstRef.current.inOrder()]);
  };

  const notify = (message, type = 'success') => {
    setNotification({ message, type });
    window.setTimeout(() => setNotification(null), 2800);
  };

  const handleAddStudent = (event) => {
    event.preventDefault();
    const name = form.name.trim();

    if (!name) {
      notify('Enter a student name.', 'error');
      return;
    }

    if (bstRef.current.search(name)) {
      notify('This student already exists in the BST.', 'error');
      return;
    }

    const validation = validateGrades(form.grades);
    if (validation.error) {
      notify(validation.error, 'error');
      return;
    }

    bstRef.current.insert({
      id: crypto.randomUUID(),
      name,
      grades: validation.grades,
      createdAt: new Date().toISOString()
    });

    refreshStudents();
    setForm({ name: '', grades: emptyGrades });
    setActiveTab('all');
    notify(`${name} was inserted into the BST.`);
  };

  const handleDeleteStudent = (name) => {
    bstRef.current.delete(name);
    refreshStudents();
    setAiTips((previous) => {
      const copy = { ...previous };
      delete copy[name];
      return copy;
    });
    if (searchResult?.name === name) {
      setSearchResult(null);
      setSearchDone(false);
    }
    notify(`${name} was removed.`, 'info');
  };

  const handleSearch = (event) => {
    event?.preventDefault();
    const name = searchName.trim();
    if (!name) {
      notify('Enter a name to search.', 'error');
      return;
    }
    const result = bstRef.current.search(name);
    setSearchResult(result);
    setSearchDone(true);
  };

  const getAITips = async (student) => {
    setLoadingAI((previous) => ({ ...previous, [student.name]: true }));

    try {
      const response = await fetch('/.netlify/functions/ai-tips', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ student })
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'AI request failed');

      setAiTips((previous) => ({ ...previous, [student.name]: data }));
    } catch (error) {
      setAiTips((previous) => ({
        ...previous,
        [student.name]: {
          overall: 'AI tips are currently using the built-in fallback mode.',
          strengths: [],
          improvements: ['Check your Netlify environment variable GROQ_API_KEY if you want live AI suggestions.'],
          generalTip: error.message || 'Please try again.'
        }
      }));
    } finally {
      setLoadingAI((previous) => ({ ...previous, [student.name]: false }));
    }
  };

  return (
    <main className="app-shell">
      <div className="background-grid" />
      <div className="glow glow-one" />
      <div className="glow glow-two" />

      {notification && (
        <div className={`notification ${notification.type}`}>
          {notification.type === 'error' ? <XCircle size={18} /> : <CheckCircle2 size={18} />}
          <span>{notification.message}</span>
        </div>
      )}

      <section className="hero">
        <div className="project-pill">
          <TreePine size={15} /> DSA Project · Binary Search Tree
        </div>
        <h1>Student Grade Tracker AI</h1>
        <p>
          Insert, search, sort, and delete student records using a BST. Then use AI-powered academic tips to improve marks subject by subject.
        </p>
      </section>

      <section className="stats-grid">
        <StatCard icon={<GraduationCap />} label="Total Students" value={students.length} note="BST nodes stored" />
        <StatCard icon={<LineChart />} label="Class Average" value={`${classAverage.toFixed(1)}%`} note="Based on entered grades" />
        <StatCard icon={<Trophy />} label="Top Student" value={topStudent ? topStudent.name : 'N/A'} note={topStudent ? `${averageGrade(topStudent.grades).toFixed(1)}% average` : 'Add students first'} />
      </section>

      <section className="panel">
        <div className="tabs">
          <button className={activeTab === 'add' ? 'active' : ''} onClick={() => setActiveTab('add')}>
            <Plus size={16} /> Add Student
          </button>
          <button className={activeTab === 'all' ? 'active' : ''} onClick={() => setActiveTab('all')}>
            <GraduationCap size={16} /> All Students
          </button>
          <button className={activeTab === 'search' ? 'active' : ''} onClick={() => setActiveTab('search')}>
            <Search size={16} /> Search BST
          </button>
        </div>

        {activeTab === 'add' && (
          <form className="form-card" onSubmit={handleAddStudent}>
            <div className="section-heading">
              <span>Insert Node</span>
              <small>Records are sorted alphabetically by name.</small>
            </div>

            <label>
              Student Name
              <input
                value={form.name}
                onChange={(event) => setForm((previous) => ({ ...previous, name: event.target.value }))}
                placeholder="Example: Ali Khan"
              />
            </label>

            <div className="grade-input-grid">
              {SUBJECTS.map((subject) => (
                <label key={subject}>
                  {subject}
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={form.grades[subject]}
                    onChange={(event) =>
                      setForm((previous) => ({
                        ...previous,
                        grades: { ...previous.grades, [subject]: event.target.value }
                      }))
                    }
                    placeholder="0-100"
                  />
                </label>
              ))}
            </div>

            <button className="primary-button" type="submit">
              Insert into BST
            </button>
          </form>
        )}

        {activeTab === 'all' && (
          <div className="student-list">
            <div className="section-heading">
              <span>In-Order Traversal</span>
              <small>Students are displayed in sorted BST order.</small>
            </div>

            {!students.length ? (
              <EmptyState />
            ) : (
              students.map((student, index) => (
                <StudentCard
                  key={student.id}
                  student={student}
                  index={index}
                  rank={getClassRank(students, student.name)}
                  tips={aiTips[student.name]}
                  loading={loadingAI[student.name]}
                  onDelete={handleDeleteStudent}
                  onGetTips={getAITips}
                />
              ))
            )}
          </div>
        )}

        {activeTab === 'search' && (
          <div className="form-card">
            <div className="section-heading">
              <span>BST Search</span>
              <small>Average case: O(log n). Worst case: O(n) if unbalanced.</small>
            </div>

            <form className="search-row" onSubmit={handleSearch}>
              <input
                value={searchName}
                onChange={(event) => {
                  setSearchName(event.target.value);
                  setSearchDone(false);
                }}
                placeholder="Enter exact student name"
              />
              <button className="primary-button" type="submit">
                Search
              </button>
            </form>

            {searchDone && (
              <div className="search-result">
                {searchResult ? (
                  <>
                    <p className="found-message">Student found in the BST.</p>
                    <StudentCard
                      student={searchResult}
                      index={0}
                      rank={getClassRank(students, searchResult.name)}
                      tips={aiTips[searchResult.name]}
                      loading={loadingAI[searchResult.name]}
                      onDelete={handleDeleteStudent}
                      onGetTips={getAITips}
                    />
                  </>
                ) : (
                  <p className="not-found-message">No BST node found for “{searchName}”.</p>
                )}
              </div>
            )}
          </div>
        )}
      </section>
    </main>
  );
}

function StatCard({ icon, label, value, note }) {
  return (
    <article className="stat-card">
      <div className="stat-icon">{icon}</div>
      <div>
        <p>{label}</p>
        <strong>{value}</strong>
        <small>{note}</small>
      </div>
    </article>
  );
}

function EmptyState() {
  return (
    <div className="empty-state">
      <TreePine size={46} />
      <h3>The BST is empty</h3>
      <p>Add your first student to create the root node.</p>
    </div>
  );
}

function StudentCard({ student, index, rank, tips, loading, onDelete, onGetTips }) {
  const [expanded, setExpanded] = useState(false);
  const average = averageGrade(student.grades);
  const grade = getLetter(average);

  const handleTipsClick = () => {
    const nextExpanded = !expanded;
    setExpanded(nextExpanded);
    if (nextExpanded && !tips && !loading) onGetTips(student);
  };

  return (
    <article className="student-card" style={{ animationDelay: `${index * 60}ms` }}>
      <div className="student-main-row">
        <div className={`grade-badge ${grade.className}`}>
          <span>{grade.letter}</span>
          <small>{grade.label}</small>
        </div>

        <div className="student-info">
          <div className="student-title-row">
            <h3>{student.name}</h3>
            <span>Rank #{rank}</span>
          </div>
          <div className="subject-chips">
            {Object.entries(student.grades).map(([subject, score]) => (
              <span key={subject} className={getLetter(score).className}>
                {subject}: {score}%
              </span>
            ))}
          </div>
        </div>

        <div className="average-box">
          <strong>{average.toFixed(1)}%</strong>
          <small>Average</small>
        </div>
      </div>

      <div className="card-actions">
        <button className="secondary-button" type="button" onClick={handleTipsClick} disabled={loading}>
          <Sparkles size={15} />
          {loading ? 'Generating AI tips...' : expanded ? 'Hide AI Tips' : 'Get AI Study Tips'}
        </button>
        <button className="danger-button" type="button" onClick={() => onDelete(student.name)} aria-label={`Delete ${student.name}`}>
          <Trash2 size={16} />
        </button>
      </div>

      {expanded && tips && <AITipsPanel tips={tips} />}
    </article>
  );
}

function AITipsPanel({ tips }) {
  return (
    <div className="ai-panel">
      <div className="ai-panel-header">
        <Brain size={18} />
        <span>AI Academic Advisor</span>
      </div>

      <p className="overall-tip">{tips.overall}</p>

      {!!tips.strengths?.length && (
        <div className="tip-group">
          <strong>Strengths</strong>
          <ul>
            {tips.strengths.map((tip, index) => (
              <li key={`strength-${index}`}>{tip}</li>
            ))}
          </ul>
        </div>
      )}

      {!!tips.improvements?.length && (
        <div className="tip-group">
          <strong>Improve Next</strong>
          <ul>
            {tips.improvements.map((tip, index) => (
              <li key={`improvement-${index}`}>{tip}</li>
            ))}
          </ul>
        </div>
      )}

      {tips.generalTip && <p className="general-tip">{tips.generalTip}</p>}
    </div>
  );
}
