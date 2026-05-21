import { useState } from "react"
import {
  AlertCircle,
  Clock,
  Eye,
  CheckCircle2,
  ChevronRight,
  Zap,
  Bell,
  Filter,
  LayoutGrid,
  ChevronLeft,
  AlertTriangle,
} from "lucide-react"
import { workItems, type WorkItem, type Priority } from "@/data/supportData"
import { ItemDetailPanel } from "@/components/support/ItemDetailPanel"
import { PageChatBar } from "@/components/PageChatBar"
import { cn } from "@/lib/utils"

// ─── 队列分组 ──────────────────────────────────────────
const queueGroups = [
  { key: "all", label: "全部", color: "text-foreground", dotColor: "bg-foreground/40" },
  { key: "资管", label: "资管", color: "text-orange-500", dotColor: "bg-orange-500" },
  { key: "投行", label: "投行", color: "text-blue-500", dotColor: "bg-blue-500" },
  { key: "零售", label: "零售", color: "text-green-600", dotColor: "bg-green-600" },
]

// ─── 风险预警数据（直接从 supportData 行内引用） ───────
const riskAlerts: { itemId: string; level: "high" | "medium" | "watch"; title: string }[] = [
  { itemId: "wi-002", level: "high", title: "资产负债率持续偏高" },
  { itemId: "wi-007", level: "high", title: "双条线策略冲突" },
  { itemId: "wi-004", level: "medium", title: "现金流量表缺失" },
  { itemId: "wi-003", level: "medium", title: "合同模板不匹配" },
  { itemId: "wi-006", level: "watch", title: "资产异常转移监控" },
]

const priorityConfig: Record<Priority, { label: string; color: string; bg: string; icon: React.ElementType }> = {
  urgent: { label: "紧急", color: "text-destructive", bg: "bg-destructive/10", icon: AlertCircle },
  normal: { label: "待办", color: "text-warning", bg: "bg-warning/10", icon: Clock },
  watch: { label: "关注", color: "text-blue-500", bg: "bg-blue-500/10", icon: Eye },
}

const sourceLabel: Record<string, string> = {
  submitted: "员工提交",
  rule: "规则触发",
  proactive: "主动介入",
}

function getRisk(itemId: string) {
  return riskAlerts.find((r) => r.itemId === itemId) || null
}

// ─── 主页面 ────────────────────────────────────────────
export function SupportPage() {
  const [activeQueue, setActiveQueue] = useState("all")
  const [selectedItem, setSelectedItem] = useState<WorkItem | null>(null)
  const [filterStatus, setFilterStatus] = useState<"all" | "pending" | "watch">("all")
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)

  const filteredItems = workItems.filter((item) => {
    const lineMatch = activeQueue === "all" || item.businessLine === activeQueue
    const statusMatch =
      filterStatus === "all"
        ? true
        : filterStatus === "pending"
        ? item.priority !== "watch" && item.status !== "done"
        : item.sourceType === "rule" || item.priority === "watch"
    return lineMatch && statusMatch
  })

  // 排序：高风险关联的排前面
  const sortedItems = [...filteredItems].sort((a, b) => {
    const ra = getRisk(a.id)
    const rb = getRisk(b.id)
    const score = { high: 0, medium: 1, watch: 2 } as const
    const sa = ra ? score[ra.level] ?? 3 : 3
    const sb = rb ? score[rb.level] ?? 3 : 3
    return sa - sb
  })

  const stats = {
    urgent: workItems.filter((i) => i.priority === "urgent" && i.status !== "done").length,
    watch: workItems.filter((i) => i.priority === "watch").length,
  }

  const getQueueCount = (key: string) => {
    if (key === "all") return workItems.filter((i) => i.status !== "done").length
    return workItems.filter((i) => i.businessLine === key && i.status !== "done").length
  }

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <div className="flex flex-1 overflow-hidden">

        {/* ── 左侧侧边栏 ── */}
        <aside
          className={cn(
            "shrink-0 border-r border-border bg-card flex flex-col transition-all duration-200 overflow-hidden",
            sidebarCollapsed ? "w-14" : "w-44"
          )}
        >
          <div className={cn("flex items-center border-b border-border py-3", sidebarCollapsed ? "justify-center px-2" : "justify-between px-3")}>
            {!sidebarCollapsed && (
              <span className="text-xs font-medium text-muted-foreground">队列</span>
            )}
            <button
              onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
              className="w-6 h-6 rounded flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-all"
            >
              {sidebarCollapsed ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronLeft className="w-3.5 h-3.5" />}
            </button>
          </div>

          <div className="flex-1 overflow-y-auto py-2 space-y-0.5">
            {queueGroups.map((g) => {
              const count = getQueueCount(g.key)
              const isActive = activeQueue === g.key
              return (
                <button
                  key={g.key}
                  onClick={() => setActiveQueue(g.key)}
                  className={cn(
                    "w-full rounded-lg transition-all duration-150",
                    sidebarCollapsed
                      ? "flex items-center justify-center h-10"
                      : "flex items-center justify-between px-3 py-2 text-sm",
                    isActive ? "bg-primary/10 text-primary font-medium" : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  )}
                >
                  {sidebarCollapsed ? (
                    <div className="relative">
                      <div className={cn("w-2 h-2 rounded-full", g.dotColor)} />
                      {count > 0 && (
                        <span className="absolute -top-1.5 -right-2 text-[9px] font-bold text-destructive">{count}</span>
                      )}
                    </div>
                  ) : (
                    <>
                      <span>{g.label}</span>
                      {count > 0 && (
                        <span className="text-xs px-1.5 py-0.5 rounded-full bg-muted text-muted-foreground">{count}</span>
                      )}
                    </>
                  )}
                </button>
              )
            })}
          </div>
          {/* 底部快捷统计 */}
          <div className="border-t border-border px-3 py-2.5 space-y-1.5">
            {!sidebarCollapsed && (
              <>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">紧急</span>
                  <span className="text-destructive font-medium">{stats.urgent}</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">关注</span>
                  <span className="text-blue-500 font-medium">{stats.watch}</span>
                </div>
              </>
            )}
          </div>
        </aside>

        {/* ── 主内容区 ── */}
        <main className="flex-1 overflow-y-auto min-w-0">
          {/* 筛选栏 */}
          <div className="sticky top-0 z-10 bg-background/95 backdrop-blur-sm border-b border-border px-5 py-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FilterBtn active={filterStatus === "all"} label="全部" icon={LayoutGrid} onClick={() => setFilterStatus("all")} />
                <FilterBtn active={filterStatus === "pending"} label="待处理" icon={Filter} onClick={() => setFilterStatus("pending")} />
                <FilterBtn active={filterStatus === "watch"} label="规则" icon={Bell} onClick={() => setFilterStatus("watch")} blue />
              </div>
              <span className="text-xs text-muted-foreground">{sortedItems.length} 项</span>
            </div>
          </div>

          <div className="px-5 py-4 space-y-2">
            {sortedItems.length === 0 && (
              <div className="text-center py-16 text-muted-foreground text-sm">暂无事项</div>
            )}
            {sortedItems.map((item) => (
              <WorkItemCard
                key={item.id}
                item={item}
                isSelected={selectedItem?.id === item.id}
                risk={getRisk(item.id)}
                onClick={() => setSelectedItem(item.id === selectedItem?.id ? null : item)}
              />
            ))}
          </div>
        </main>

        {/* ── 右侧详情面板 ── */}
        {selectedItem && (
          <ItemDetailPanel item={selectedItem} onClose={() => setSelectedItem(null)} />
        )}
      </div>

      <PageChatBar
        context="support"
        agentName="业务支持助手"
        placeholder="向 AI 提问…"
      />
    </div>
  )
}

// ─── 子组件 ────────────────────────────────────────────

function FilterBtn({ active, icon: Icon, label, onClick, blue }: {
  active: boolean; icon: React.ElementType; label: string; onClick: () => void; blue?: boolean
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium transition-all",
        active
          ? blue ? "bg-blue-500 text-white" : "bg-primary text-primary-foreground"
          : "bg-muted text-muted-foreground hover:text-foreground"
      )}
    >
      <Icon className="w-3 h-3" />
      {label}
    </button>
  )
}

function WorkItemCard({ item, isSelected, risk, onClick }: {
  item: WorkItem; isSelected: boolean; risk: { level: string; title: string } | null; onClick: () => void
}) {
  const pCfg = priorityConfig[item.priority]
  const PIcon = pCfg.icon

  return (
    <div
      onClick={onClick}
      className={cn(
        "group bg-card border rounded-xl px-4 py-3.5 cursor-pointer transition-all duration-150",
        isSelected
          ? "border-primary shadow-sm ring-1 ring-primary/15"
          : risk?.level === "high"
          ? "border-destructive/30 hover:border-destructive/50"
          : "border-border hover:border-primary/30 hover:shadow-sm"
      )}
    >
      <div className="flex items-start gap-3">
        {/* 左侧：优先级 */}
        <div className={cn("flex items-center gap-1 shrink-0 px-2 py-1 rounded-lg", pCfg.bg)}>
          <PIcon className={cn("w-3 h-3", pCfg.color)} />
          <span className={cn("text-xs font-medium", pCfg.color)}>{pCfg.label}</span>
        </div>

        {/* 中间：内容 */}
        <div className="flex-1 min-w-0">
          {/* 标题行 */}
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <span className="text-sm font-medium text-foreground leading-snug">{item.title}</span>
            {risk && (
              <span className={cn(
                "text-[10px] px-1.5 py-0.5 rounded font-medium",
                risk.level === "high" ? "bg-destructive/10 text-destructive" :
                risk.level === "medium" ? "bg-warning/10 text-warning" :
                "bg-blue-500/10 text-blue-500"
              )}>
                {risk.title}
              </span>
            )}
            {item.status === "escalated" && (
              <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-destructive/10 text-destructive font-medium">已提请协同</span>
            )}
          </div>

          {/* 元信息 */}
          <div className="flex items-center gap-2 text-xs text-muted-foreground flex-wrap">
            <span>{sourceLabel[item.sourceType]}</span>
            <span>·</span>
            <span className={cn(
              "font-medium",
              item.businessLine === "资管" ? "text-orange-600" :
              item.businessLine === "投行" ? "text-blue-600" :
              "text-green-700"
            )}>{item.businessLine}</span>
            <span>·</span>
            <span>{item.stage}</span>
            <span>·</span>
            <span>{item.submitter}</span>
            <span>·</span>
            <span>{item.submittedAt}</span>
          </div>
        </div>

        {/* 右侧：AI 一键操作 */}
        <div className="flex items-center gap-1.5 shrink-0">
          {item.sourceType === "rule" ? (
            <ActionBtn label="介入" variant="primary" onClick={(e) => e.stopPropagation()} />
          ) : item.status === "escalated" ? (
            <ActionBtn label="查看" variant="ghost" onClick={(e) => e.stopPropagation()} />
          ) : (
            <>
              {item.aiAction === "supplement" && (
                <ActionBtn label="退回补录" variant="danger" icon={AlertTriangle} onClick={(e) => e.stopPropagation()} />
              )}
              {item.aiAction === "handle" && (
                <ActionBtn label="快速处理" variant="primary" icon={CheckCircle2} onClick={(e) => e.stopPropagation()} />
              )}
              {item.aiAction === "escalate" && (
                <ActionBtn label="提请协同" variant="danger" icon={Zap} onClick={(e) => e.stopPropagation()} />
              )}
            </>
          )}
          <ChevronRight className={cn(
            "w-4 h-4 text-muted-foreground/30 transition-all",
            isSelected ? "rotate-90 text-primary" : "group-hover:text-primary/50"
          )} />
        </div>
      </div>
    </div>
  )
}

function ActionBtn({ label, variant, icon: Icon, onClick }: {
  label: string; variant: "primary" | "ghost" | "danger"; icon?: React.ElementType
  onClick: (e: React.MouseEvent) => void
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all duration-150",
        variant === "primary" && "bg-primary text-primary-foreground hover:opacity-90",
        variant === "ghost" && "bg-muted text-muted-foreground hover:text-foreground hover:bg-muted/80",
        variant === "danger" && "bg-destructive/10 text-destructive border border-destructive/20 hover:bg-destructive/20"
      )}
    >
      {Icon && <Icon className="w-3 h-3" />}
      {label}
    </button>
  )
}
