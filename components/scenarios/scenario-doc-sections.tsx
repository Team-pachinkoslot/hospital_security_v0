import {
  safetyPromises,
  scoringModel,
  scoringNotes,
  tacticLegend,
  type ScenarioDoc,
} from '@/lib/scenario-docs'

const tableWrap = 'overflow-x-auto rounded-lg border border-border bg-card'
const th = 'px-3 py-2 text-left text-xs font-medium text-muted-foreground'
const td = 'px-3 py-2 align-top'

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-3">
      <h2 id={id} className="text-lg font-bold">{title}</h2>
      {children}
    </section>
  )
}

export function ScenarioDocSections({ doc }: { doc: ScenarioDoc }) {
  const tacticName = (id: string) => tacticLegend.find((t) => t.id === id)?.name ?? ''
  return (
    <>
      <Section id="doc-overview" title="概要・学習目標">
        <p className="text-pretty text-sm text-muted-foreground">{doc.overview}</p>
        <dl className="grid gap-x-4 gap-y-1 text-sm sm:grid-cols-[8rem_1fr]">
          <dt className="text-muted-foreground">難易度</dt><dd>{doc.difficultyNote}</dd>
          <dt className="text-muted-foreground">所要時間</dt><dd>{doc.estimatedMinutes}分（定義書の想定）</dd>
          <dt className="text-muted-foreground">対象ロール</dt><dd>{doc.targetRoles}</dd>
          <dt className="text-muted-foreground">想定モード</dt><dd>{doc.mode}</dd>
          <dt className="text-muted-foreground">バージョン</dt><dd className="font-mono">{doc.version}</dd>
        </dl>
        <ul className="list-disc pl-5 text-sm">
          {doc.objectives.map((o) => <li key={o}>{o}</li>)}
        </ul>
      </Section>

      <Section id="doc-range" title="初期環境：レンジ構成と仕込む弱点">
        <div className={tableWrap}>
          <table className="w-full text-sm">
            <thead><tr><th className={th}>ホスト</th><th className={th}>セグメント</th><th className={th}>役割</th></tr></thead>
            <tbody>
              {doc.hosts.map((h) => (
                <tr key={h.host} className="border-t border-border">
                  <td className={`${td} font-mono`}>{h.host}</td><td className={td}>{h.segment}</td><td className={td}>{h.role}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className={tableWrap}>
          <table className="w-full text-sm">
            <thead><tr><th className={th}>ID</th><th className={th}>ホスト</th><th className={th}>弱点（レンジ内の設定上のもの）</th></tr></thead>
            <tbody>
              {doc.weaknesses.map((w) => (
                <tr key={w.id} className="border-t border-border">
                  <td className={`${td} font-mono`}>{w.id}</td><td className={td}>{w.host}</td><td className={td}>{w.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-sm text-muted-foreground">Blueの初期状態：{doc.blueInitial}</p>
      </Section>

      <Section id="doc-phases" title="攻撃フェーズ（ATT&CK対応）">
        <div className={tableWrap}>
          <table className="w-full text-sm">
            <thead><tr><th className={th}>#</th><th className={th}>戦術</th><th className={th}>Redがすること（概要）</th><th className={th}>残る痕跡（Blueが見る）</th></tr></thead>
            <tbody>
              {doc.phases.map((p) => (
                <tr key={p.id} className="border-t border-border">
                  <td className={`${td} font-mono`}>{p.id}</td>
                  <td className={td}><span className="font-mono text-xs text-muted-foreground">{p.tactic}</span><br />{tacticName(p.tactic)}・{p.name}</td>
                  <td className={td}>{p.red}</td><td className={td}>{p.trace}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-sm text-muted-foreground">{doc.phaseNote}</p>
      </Section>

      <Section id="doc-injects" title="インジェクト（White投入イベント）">
        <div className={tableWrap}>
          <table className="w-full text-sm">
            <thead><tr><th className={th}>経過</th><th className={th}>宛先</th><th className={th}>チャネル</th><th className={th}>内容</th></tr></thead>
            <tbody>
              {doc.injects.map((i) => (
                <tr key={i.at} className="border-t border-border">
                  <td className={`${td} whitespace-nowrap`}>{i.at}分</td><td className={td}>{i.to}</td><td className={td}>{i.channel}</td><td className={td}>{i.text}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section id="doc-flags" title="フラグと採点">
        <div className={tableWrap}>
          <table className="w-full text-sm">
            <thead><tr><th className={th}>ID</th><th className={th}>Redのフラグ</th><th className={th}>種別</th><th className={th}>配点</th></tr></thead>
            <tbody>
              {doc.flags.map((f) => (
                <tr key={f.id} className="border-t border-border">
                  <td className={`${td} font-mono`}>{f.id}</td><td className={td}>{f.text}</td><td className={td}>{f.type}</td><td className={td}>{f.points}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <ul className="list-disc pl-5 text-sm">
          {doc.scoringPoints.map((s) => <li key={s}>{s}</li>)}
        </ul>
      </Section>

      <Section id="doc-detect" title="防御側の検知・対応ポイント">
        <div className={tableWrap}>
          <table className="w-full text-sm">
            <thead><tr><th className={th}>段階</th><th className={th}>検知ポイント</th><th className={th}>対応</th></tr></thead>
            <tbody>
              {doc.detection.map((d) => (
                <tr key={d.stage} className="border-t border-border">
                  <td className={`${td} whitespace-nowrap`}>{d.stage}</td><td className={td}>{d.detect}</td><td className={td}>{d.respond}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {doc.responseNotes.map((n) => <p key={n} className="text-sm">{n}</p>)}
      </Section>

      <Section id="doc-lessons" title="解説・対策">
        <ul className="flex flex-col gap-2 text-sm">
          {doc.countermeasures.map((c) => (
            <li key={c.title}><span className="font-medium">{c.title}</span>：{c.body}</li>
          ))}
        </ul>
        <p className="text-sm text-muted-foreground">{doc.closing}</p>
      </Section>
    </>
  )
}

export function CommonScenarioInfo() {
  return (
    <div className="flex flex-col gap-8">
      <Section id="common-scoring" title="共通採点モデル">
        <div className={tableWrap}>
          <table className="w-full text-sm">
            <thead><tr><th className={th}>側</th><th className={th}>軸</th><th className={th}>配点</th><th className={th}>算出</th></tr></thead>
            <tbody>
              {scoringModel.map((s) => (
                <tr key={`${s.side}-${s.axis}`} className="border-t border-border">
                  <td className={td}>{s.side}</td><td className={td}>{s.axis}</td><td className={td}>{s.max}</td><td className={td}>{s.basis}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-sm text-muted-foreground">{scoringNotes}</p>
      </Section>
      <Section id="common-tactics" title="ATT&CK戦術の凡例">
        <div className={tableWrap}>
          <table className="w-full text-sm">
            <thead><tr><th className={th}>ID</th><th className={th}>戦術</th><th className={th}>演習での意味合い</th></tr></thead>
            <tbody>
              {tacticLegend.map((t) => (
                <tr key={t.id} className="border-t border-border">
                  <td className={`${td} font-mono`}>{t.id}</td><td className={td}>{t.name}</td><td className={td}>{t.meaning}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>
      <Section id="common-safety" title="安全上の約束">
        <ul className="list-disc pl-5 text-sm">
          {safetyPromises.map((s) => <li key={s}>{s}</li>)}
        </ul>
        <p className="text-sm text-muted-foreground">
          各シナリオの攻撃フェーズは教育目的の概念レベルの記述であり、実行可能な攻撃コードや製品固有の手順は含みません。
        </p>
      </Section>
    </div>
  )
}
