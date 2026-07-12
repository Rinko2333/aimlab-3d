interface PauseMenuProps {
  onResume: () => void
  onRestart: () => void
  onExit: () => void
}

export default function PauseMenu({ onResume, onRestart, onExit }: PauseMenuProps) {
  return (
    <div className="pause-menu">
      <div className="pause-title">已暂停</div>
      <div className="pause-buttons">
        <button className="btn-big" onClick={onResume}>继续训练</button>
        <button className="btn-secondary" onClick={onRestart}>重新开始</button>
        <button className="btn-secondary" onClick={onExit}>返回菜单</button>
      </div>
      <div className="pause-hint">点击"继续训练"重新锁定鼠标</div>
    </div>
  )
}
