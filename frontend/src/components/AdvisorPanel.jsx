import { useEffect, useState } from 'react'
import {
  Check,
  CircleHelp,
  Lightbulb,
  Send,
  Sparkles,
} from 'lucide-react'
import { analyzeFinances } from '../services/api'

const QUICK_PROMPTS = [
  'Analyze my spending habits',
  'Where can I cut unnecessary costs?',
  'Build a monthly saving plan',
]

const ANALYSIS_STEPS = [
  { title: 'Data Analysis', description: 'Reviewing your spending patterns' },
  { title: 'Budget Planning', description: 'Finding practical ways to balance your budget' },
  { title: 'Final Recommendation', description: 'Preparing clear, personalized next steps' },
]

function pickText(value) {
  if (typeof value === 'string') return value
  if (value === undefined || value === null) return ''
  return JSON.stringify(value, null, 2)
}

function normalizeAnalysis(result) {
  const steps =
    result?.executionLogs ??
    result?.agentLogs ??
    result?.pipeline ??
    result?.logs ??
    result?.steps ??
    []
  const logs = Array.isArray(steps)
    ? steps.map((step, index) => {
        if (typeof step === 'string') {
          return { name: step, detail: '', key: `${step}-${index}` }
        }
        return {
          name:
            step.agentName ??
            step.agent ??
            step.name ??
            step.step ??
            `Agent ${index + 1}`,
          detail: pickText(
            step.message ??
              step.description ??
              step.output ??
              step.result ??
              step.status,
          ),
          key: `${step.agentName ?? step.agent ?? step.name ?? index}-${index}`,
        }
      })
    : []

  const advice =
    result?.finalAdvice ??
    result?.advice ??
    result?.recommendation ??
    result?.response ??
    result?.analysis ??
    result?.result ??
    result?.message

  return { logs, advice: pickText(advice) }
}

export function AdvisorPanel({ onError }) {
  const [query, setQuery] = useState('')
  const [analysis, setAnalysis] = useState(null)
  const [loading, setLoading] = useState(false)
  const [activeStep, setActiveStep] = useState(0)

  useEffect(() => {
    if (!loading) return undefined
    const timer = window.setInterval(() => {
      setActiveStep((current) => Math.min(current + 1, ANALYSIS_STEPS.length - 1))
    }, 850)
    return () => window.clearInterval(timer)
  }, [loading])

  async function submitQuery(event) {
    event.preventDefault()
    const cleanQuery = query.trim()
    if (!cleanQuery || loading) return
    setLoading(true)
    setActiveStep(0)
    onError('')
    const startedAt = Date.now()
    try {
      const result = await analyzeFinances(cleanQuery)
      const elapsed = Date.now() - startedAt
      const minimumProgressTime = 2550
      if (elapsed < minimumProgressTime) {
        await new Promise((resolve) => {
          window.setTimeout(resolve, minimumProgressTime - elapsed)
        })
      }
      setAnalysis(normalizeAnalysis(result))
    } catch (error) {
      onError(error.message)
    } finally {
      setLoading(false)
    }
  }

  function setPrompt(prompt) {
    setQuery(prompt)
  }

  return (
    <section className="surface advisor-panel advisor-workspace" aria-labelledby="advisor-heading">
      <div className="advisor-header">
        <div className="advisor-title-group">
          <span className="panel-icon advisor-icon" aria-hidden="true">
            <Sparkles />
          </span>
          <div>
            <h2 className="panel-title" id="advisor-heading">
              AI financial advisor
            </h2>
            <p className="panel-description">
              Thoughtful guidance shaped around your everyday spending.
            </p>
          </div>
        </div>
        <span className="eyebrow-pill">Here to help</span>
      </div>

      <div className="advisor-layout">
        <div className="advisor-prompt-column">
          <p className="advisor-section-kicker">Ask your question</p>
          <form className="ai-form" onSubmit={submitQuery}>
            <label className="visually-hidden" htmlFor="advisor-query">
              Ask your financial advisor
            </label>
            <textarea
              className="field-control ai-textarea"
              id="advisor-query"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Ask anything about your spending, savings, or budget…"
              maxLength={1200}
              required
            />
            <button className="primary-button ai-submit" type="submit" disabled={loading || !query.trim()}>
              {loading ? <span className="spinner" /> : <Send />}
              {loading ? 'Thinking…' : 'Ask advisor'}
            </button>
          </form>
          <div className="quick-prompts" aria-label="Suggested questions">
            {QUICK_PROMPTS.map((prompt) => (
              <button
                className="quick-prompt"
                key={prompt}
                type="button"
                onClick={() => setPrompt(prompt)}
              >
                {prompt}
              </button>
            ))}
          </div>
          <div className="advisor-prompt-note">
            <Sparkles aria-hidden="true" />
            Your advisor uses your expense history to shape each response.
          </div>
        </div>

        <div className="advisor-results-column">
          <div className="subsection-heading">
            <h3 className="subsection-title">Agent pipeline</h3>
            <span className={`live-label ${loading ? 'live-label-running' : ''}`}>
              <span />
              {loading ? 'Running' : analysis ? 'Complete' : 'Ready'}
            </span>
          </div>

          <div className="pipeline">
            {ANALYSIS_STEPS.map((step, index) => {
              const log = analysis?.logs[index]
              const isComplete = Boolean(analysis) || (loading && index < activeStep)
              const isActive = loading && index === activeStep
              return (
                <div className="pipeline-step" key={step.title}>
                  <span
                    className={[
                      'step-node',
                      isComplete ? 'step-node-complete' : '',
                      isActive ? 'step-node-active' : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                  >
                    {isComplete ? <Check /> : index + 1}
                  </span>
                  <div className="step-copy">
                    <p className="step-name">{step.title}</p>
                    <p className="step-detail">
                      {loading && isActive
                        ? [
                            'Step 1: Supervisor routing query...',
                            'Step 2: Data Analyst scanning transactions...',
                            'Step 3: Budget Advisor drafting recommendations...',
                          ][index]
                        : isComplete
                          ? log?.detail || 'Complete'
                          : step.description}
                    </p>
                  </div>
                </div>
              )
            })}
          </div>
          {!analysis && !loading && (
            <div className="pipeline-empty">
              <CircleHelp
                aria-hidden="true"
                style={{ width: 13, height: 13, verticalAlign: '-3px', marginRight: 5 }}
              />
              Your analysis progress will appear here after your first question.
            </div>
          )}

          <div className="advisor-report-heading">
            <span className="advisor-report-line" />
            <div className="subsection-heading">
              <h3 className="subsection-title">Your advisory</h3>
              {analysis?.advice && <span className="report-ready-pill">Personalized report</span>}
            </div>
          </div>
          {loading ? (
            <div className="advisory-loading" aria-live="polite">
              <span className="spinner" />
              <span>Preparing your personalized report…</span>
            </div>
          ) : analysis?.advice ? (
            <div className="advisory-card" aria-live="polite">
              <div className="advisory-title-row">
                <Lightbulb aria-hidden="true" />
                <p className="advisory-title">Personalized insight</p>
              </div>
              <p className="advisory-content">{analysis.advice}</p>
            </div>
          ) : (
            <div className="advisor-empty">
              Ask a question to get thoughtful, personalized guidance based on your finances.
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
