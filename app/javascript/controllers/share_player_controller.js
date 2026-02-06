// 分享播放页面控制器
// 功能：简洁的单曲播放控制
import { Controller } from "@hotwired/stimulus"

export default class extends Controller {
  static targets = [
    "audioPlayer"
  ]

  // 使用 vinyl-player 的 targets
  static outlets = ["vinyl-player"]

  static values = {
    audioUrl: String,
    title: String,
    artist: String
  }

  connect() {
    console.log("🎵 分享播放器已连接", this.titleValue)

    this.isPlaying = false
    this.circumference = 2 * Math.PI * 150 // _vinyl_player 使用半径 150

    // 设置音频源
    if (this.audioUrlValue) {
      this.audioPlayerTarget.src = this.audioUrlValue
    }

    // 绑定音频事件
    this.bindAudioEvents()

    // 绑定点击事件到唱片封面
    this.bindClickEvents()

    // 初始化显示遮罩层（暂停状态）
    this.showPauseOverlay()
  }

  disconnect() {
    console.log("分享播放器已断开连接")
    this.audioPlayerTarget.pause()
    this.audioPlayerTarget.removeEventListener('timeupdate', this.handleTimeUpdate)
    this.audioPlayerTarget.removeEventListener('loadedmetadata', this.handleLoadedMetadata)
    this.audioPlayerTarget.removeEventListener('ended', this.handleEnded)

    // 移除点击事件监听器
    if (this.vinylCover && this.handleClick) {
      this.vinylCover.removeEventListener('click', this.handleClick)
    }
  }

  bindAudioEvents() {
    this.handleTimeUpdate = () => this.updateProgress()
    this.handleLoadedMetadata = () => this.updateDuration()
    this.handleEnded = () => this.handleSongEnded()

    this.audioPlayerTarget.addEventListener('timeupdate', this.handleTimeUpdate)
    this.audioPlayerTarget.addEventListener('loadedmetadata', this.handleLoadedMetadata)
    this.audioPlayerTarget.addEventListener('ended', this.handleEnded)
  }

  // 绑定点击事件到唱片封面
  bindClickEvents() {
    this.handleClick = () => this.togglePlay()
    if (this.vinylCover) {
      this.vinylCover.addEventListener('click', this.handleClick)
    }
  }

  // 获取 vinyl-player 的元素
  get vinylCover() {
    return this.element.querySelector('[data-vinyl-player-target="vinylCover"]')
  }

  get progressCircle() {
    return this.element.querySelector('[data-vinyl-player-target="progressCircle"]')
  }

  get pauseOverlay() {
    return this.element.querySelector('[data-vinyl-player-target="pauseOverlay"]')
  }

  // 播放/暂停切换
  togglePlay() {
    if (this.isPlaying) {
      this.pause()
    } else {
      this.play()
    }
  }

  // 播放
  play() {
    if (!this.audioPlayerTarget.src) {
      console.warn("音频地址为空")
      return
    }

    this.audioPlayerTarget.play()
      .then(() => {
        this.isPlaying = true
        this.hidePauseOverlay()
        this.startRotation()
        console.log("▶️ 播放:", this.titleValue)
      })
      .catch(error => {
        console.error("播放失败:", error)
      })
  }

  // 暂停
  pause() {
    this.audioPlayerTarget.pause()
    this.isPlaying = false
    this.showPauseOverlay()
    this.stopRotation()
    console.log("⏸ 暂停")
  }

  // 显示暂停遮罩层
  showPauseOverlay() {
    if (this.pauseOverlay) {
      this.pauseOverlay.classList.remove("opacity-0")
    }
    if (this.vinylCover) {
      this.vinylCover.dataset.playing = "false"
    }
  }

  // 隐藏暂停遮罩层
  hidePauseOverlay() {
    if (this.pauseOverlay) {
      this.pauseOverlay.classList.add("opacity-0")
    }
    if (this.vinylCover) {
      this.vinylCover.dataset.playing = "true"
    }
  }

  // 开始唱片旋转
  startRotation() {
    if (this.vinylCover) {
      this.vinylCover.style.animation = "spin 3s linear infinite"
    }
  }

  // 停止唱片旋转
  stopRotation() {
    if (this.vinylCover) {
      this.vinylCover.style.animation = ""
    }
  }

  // 更新播放进度
  updateProgress() {
    const audio = this.audioPlayerTarget
    if (audio.duration && !isNaN(audio.duration) && this.progressCircle) {
      const percent = audio.currentTime / audio.duration

      // 更新圆形进度环
      const offset = this.circumference * (1 - percent)
      this.progressCircle.style.strokeDashoffset = offset
    }
  }

  // 更新总时长
  updateDuration() {
    // 音频元数据加载完成
  }

  // 歌曲播放结束
  handleSongEnded() {
    this.isPlaying = false
    this.showPauseOverlay()
    this.stopRotation()
    if (this.progressCircle) {
      this.progressCircle.style.strokeDashoffset = this.circumference
    }
  }
}
