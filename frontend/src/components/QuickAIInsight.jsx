import { useState } from 'react'
import { ArrowUpRight, Lightbulb, Sparkles } from 'lucide-react'
import { analyzeFinances } from '../services/api'

const INSIGHT_QUERY = 'Give me one concise insight based on my recent spending.'

function getAdvice(result) {
  const advice =
    result?.finalAdvice ??
    result?.advice ??
    result?.recommendation ??
    result?.response ??
    result?.analysis ??
    result?.result ??
    result?.message
  if (typeof advice === 'string') return advice
  return advice ? JSON.stringify(advice, null, 2) : ''
}

export function QuickAIInsight({ onOpenAdvisor, onError }) {
  const [insight, setInsight] = useState('')
  const [loading, setLoading] = useState(false)

  async function generateInsight() {
    setLoading(true)
    onError('')
    try {
      const result = await analyzeFinances(INSIGHT_QUERY)
      setInsight(getAdvice(result) || 'Your financial advisor is ready for a deeper question.')
    } catch (error) {
      onError(error.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="surface quick-insight-card" aria-labelledby="quick-insight-title">
      <div className="quick-insight-top">
        <span className="quick-insight-icon" aria-hidden="true">
          <Lightbulb />
        </span>
        <span className="quick-insight-label">
          <Sparkles aria-hidden="true" />
          Financial health tip
        </span>
      </div>
      <h2 className="quick-insight-title" id="quick-insight-title">
        Your next good money move.
      </h2>
      <p className="quick-insight-copy">
        {insight ||
          'Get a helpful, concise tip based on your recent spending.'}
      </p>
      <div className="quick-insight-actions">
        <button
          className="primary-button"
          type="button"
          onClick={generateInsight}
          disabled={loading}
        >
          {loading ? <span className="spinner" /> : <Sparkles />}
          {loading ? 'Thinking…' : insight ? 'Refresh insight' : 'Generate insight'}
        </button>
        <button className="insight-link" type="button" onClick={onOpenAdvisor}>
          Talk to your advisor <ArrowUpRight aria-hidden="true" />
        </button>
      </div>
    </section>
  )
}
