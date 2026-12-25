import { useEffect, useState } from 'react'
import { apiRequest, formatYuan, type CourseDetail, type CourseSummary } from '../api/client'
import { useAuth } from '../auth/AuthContext'
import { PageShell } from '../components/PageShell'

interface Props {
  base: string
  onBack: () => void
  onOpenTools: () => void
  onNavigate: (key: string) => void
}

export function VideoPage({ base, onBack, onOpenTools, onNavigate }: Props) {
  const { user } = useAuth()
  const [courses, setCourses] = useState<CourseSummary[]>([])
  const [selectedId, setSelectedId] = useState('')
  const [detail, setDetail] = useState<CourseDetail | null>(null)
  const [activeLesson, setActiveLesson] = useState<string>('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let alive = true
    apiRequest<{ items: CourseSummary[] }>('/v1/public/courses?pageSize=50', { auth: false })
      .then((d) => {
        if (!alive) return
        setCourses(d.items)
        if (d.items.length > 0 && !selectedId) setSelectedId(d.items[0].id)
      })
      .catch(() => { if (alive) setCourses([]) })
      .finally(() => { if (alive) setLoading(false) })
    return () => { alive = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (!selectedId) { setDetail(null); return }
    let alive = true
    apiRequest<{ course: CourseDetail }>(`/v1/public/courses/${selectedId}`)
      .then((d) => {
        if (!alive) return
        setDetail(d.course)
        const firstUnlocked = d.course.lessons.find((l) => l.unlocked)
        setActiveLesson(firstUnlocked ? firstUnlocked.id : '')
      })
      .catch(() => { if (alive) setDetail(null) })
    return () => { alive = false }
  }, [selectedId, user?.id])

  const playing = detail?.lessons.find((l) => l.id === activeLesson && l.unlocked && l.videoUrl)

  return (
    <PageShell
      base={base}
      title="视频学习"
      subtitle="跨境实操视频课程，免费试看与会员精品课随心学"
      activeKey="video"
      onBack={onBack}
      onOpenTools={onOpenTools}
      onNavigate={onNavigate}
    >
      {loading ? (
        <div className="yd-panel yd-muted">加载课程中…</div>
      ) : courses.length === 0 ? (
        <div className="yd-panel yd-empty-box">
          <h3>课程筹备中</h3>
          <p className="yd-muted">管理员可在「后台管理 → 内容发布 → 视频课程」中创建课程并上传课时视频地址。</p>
        </div>
      ) : (
        <div className="yd-video-layout">
          <aside className="yd-video-sidebar">
            {courses.map((c) => (
              <button
                key={c.id}
                type="button"
                className={`yd-course-item${selectedId === c.id ? ' is-active' : ''}`}
                onClick={() => setSelectedId(c.id)}
              >
                <div className="yd-course-title">{c.title}</div>
                <div className="yd-course-meta">
                  <span>{c.category} · {c.level}</span>
                  <span className={`yd-badge ${c.isFree || c.priceCents === 0 ? 'yd-badge--ok' : 'yd-badge--pending'}`}>
                    {c.isFree || c.priceCents === 0 ? '免费' : formatYuan(c.priceCents)}
                  </span>
                </div>
                <div className="yd-muted yd-small">{c.lessonCount} 节课时</div>
              </button>
            ))}
          </aside>

          <div className="yd-video-main">
            {detail ? (
              <div className="yd-panel">
                <h2 className="yd-panel-title">{detail.title}</h2>
                {detail.summary && <p className="yd-muted">{detail.summary}</p>}
                {!detail.unlocked && (
                  <div className="yd-alert yd-alert--info">
                    本课程含付费课时，开通会员（全站通看权益）或联系管理员开通对应课程权益后即可解锁全部视频。
                    <button type="button" className="yd-btn yd-btn--soft yd-inline-btn" onClick={() => onNavigate('pricing')}>查看会员套餐</button>
                  </div>
                )}

                {playing ? (
                  <>
                    <div className="yd-player-box">
                      <video key={playing.videoUrl} controls preload="metadata" src={playing.videoUrl} className="yd-player">
                        当前浏览器不支持 video 播放，可点击下方链接观看。
                      </video>
                      <div className="yd-now-playing">
                        <span>正在播放：{playing.title}</span>
                        <a className="yd-link" href={playing.videoUrl} target="_blank" rel="noopener noreferrer">新窗口打开 ↗</a>
                      </div>
                    </div>
                    {playing.content && (
                      <div className="yd-lesson-notes">
                        <h3 className="yd-section-subtitle">本课时讲义</h3>
                        <div className="yd-rich-text" dangerouslySetInnerHTML={{ __html: playing.content }} />
                      </div>
                    )}
                  </>
                ) : (
                  <div className="yd-empty-box yd-muted">选择下方已解锁的课时开始学习</div>
                )}

                <h3 className="yd-section-subtitle">课程目录</h3>
                <ul className="yd-lesson-list">
                  {detail.lessons.map((l, idx) => (
                    <li key={l.id}>
                      <button
                        type="button"
                        className={`yd-lesson-row${activeLesson === l.id ? ' is-active' : ''}`}
                        onClick={() => { if (l.unlocked) setActiveLesson(l.id); else onNavigate('pricing') }}
                      >
                        <span className="yd-lesson-idx">{idx + 1}</span>
                        <span className="yd-lesson-name">{l.title}</span>
                        {l.isFree ? (
                          <span className="yd-badge yd-badge--ok">免费试看</span>
                        ) : l.unlocked ? (
                          <span className="yd-badge yd-badge--ok">已解锁</span>
                        ) : (
                          <span className="yd-badge yd-badge--lock">🔒 付费课时 · 去解锁</span>
                        )}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <div className="yd-panel yd-muted">请选择左侧课程</div>
            )}
          </div>
        </div>
      )}
    </PageShell>
  )
}
