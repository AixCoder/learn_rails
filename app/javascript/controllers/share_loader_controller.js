// 分享页面专用的控制器 - 负责调用 API 加载歌曲数据
import { Controller } from "@hotwired/stimulus"

export default class extends Controller {
  static targets = ["loadingIndicator", "songInfo", "songTitle", "songArtist", "errorMessage"]
  static values = {
    songId: String
  }

  // 播放控制相关属性
  isPlaying = false
  currentRotation = 0
  rotationAnimationId = null
  circumference = 2 * Math.PI * 150

  connect() {
    console.log("🎵 ShareLoader 控制器已连接，songId:", this.songIdValue)
    this.loadSongData()
    this.bindPlayerEvents()
  }

  bindPlayerEvents() {
    // 绑定唱片封面点击事件
    const vinylCover = this.element.querySelector('.vinyl-cover-wrapper')
    if (vinylCover) {
      vinylCover.addEventListener('click', () => this.togglePlay())
    }

    // 绑定音频事件
    const audio = this.element.querySelector('[data-vinyl-player-target="audio"]')
    if (audio) {
      audio.addEventListener('timeupdate', () => this.updateProgress())
      audio.addEventListener('ended', () => this.onAudioEnded())
    }
  }

  async loadSongData() {
    // 同时调用两个 API
    const [audioResult, infoResult] = await Promise.all([
      this.loadAudioUrl(),
      this.loadSongInfo()
    ])

    if (infoResult.success) {
      this.showSongInfo(infoResult.data)
    } else {
      this.showError()
    }
  }

  async loadAudioUrl() {
    try {
      const response = await fetch(`/api/songs/${this.songIdValue}/audio`)
      if (!response.ok) throw new Error('获取音频失败')
      const data = await response.json()

      // 设置音频源到 vinyl_player 的 audio 元素
      const audioElement = this.element.querySelector('[data-vinyl-player-target="audio"]')
      if (audioElement && data.audio_url) {
        audioElement.src = data.audio_url
      }
      return { success: true, data }
    } catch (error) {
      console.error('加载音频失败:', error)
      return { success: false, error }
    }
  }

  async loadSongInfo() {
    try {
      const response = await fetch(`/api/songs/${this.songIdValue}/info`)
      if (!response.ok) throw new Error('获取歌曲信息失败')
      const data = await response.json()
      return { success: true, data }
    } catch (error) {
      console.error('加载歌曲信息失败:', error)
      return { success: false, error }
    }
  }

  showSongInfo(data) {
    // 更新歌曲信息文本
    this.songTitleTarget.textContent = data.title || '未知歌曲'
    this.songArtistTarget.textContent = data.artist || '未知艺术家'

    // 更新封面图片
    const coverImageTarget = this.element.querySelector('[data-vinyl-player-target="coverImage"]')
    const vinylCoverWrapper = this.element.querySelector('.vinyl-cover-wrapper')

    if (data.cover_image && coverImageTarget) {
      // 检查当前是 img 还是 div（占位图）
      if (coverImageTarget.tagName === 'DIV') {
        // 当前是占位图，需要创建 img 元素替换
        const newImg = document.createElement('img')
        newImg.id = 'coverImage'
        newImg.src = data.cover_image
        newImg.alt = data.title || '歌曲封面'
        newImg.className = 'vinyl-cover-image'
        newImg.setAttribute('data-vinyl-player-target', 'coverImage')

        // 替换占位图
        coverImageTarget.parentNode.replaceChild(newImg, coverImageTarget)
      } else {
        // 已经是 img 元素，直接更新 src
        coverImageTarget.src = data.cover_image
        coverImageTarget.alt = data.title || '歌曲封面'
      }
    }

    // 切换显示状态
    this.loadingIndicatorTarget.classList.add('hidden')
    this.songInfoTarget.classList.remove('hidden')

    // 确保初始状态为暂停（显示遮罩层）
    this.updatePauseVisualState()
  }

  showError() {
    this.loadingIndicatorTarget.classList.add('hidden')
    this.errorMessageTarget.classList.remove('hidden')
  }

  // ========== 播放控制 ==========

  togglePlay() {
    if (this.isPlaying) {
      this.pause()
    } else {
      this.play()
    }
  }

  async play() {
    const audio = this.element.querySelector('[data-vinyl-player-target="audio"]')

    if (!audio || !audio.src) {
      console.log('音频尚未加载')
      return
    }

    try {
      await audio.play()
      this.isPlaying = true

      // 更新视觉状态
      this.updatePlayVisualState()

      // 开始旋转动画
      this.startRotation()

      console.log('▶️ 开始播放')
    } catch (error) {
      console.error('播放失败:', error)
    }
  }

  pause() {
    const audio = this.element.querySelector('[data-vinyl-player-target="audio"]')

    if (audio) {
      audio.pause()
    }

    this.isPlaying = false

    // 更新视觉状态
    this.updatePauseVisualState()

    // 停止旋转动画
    this.stopRotation()

    console.log('⏸️ 暂停播放')
  }

  // ========== 视觉状态更新 ==========

  updatePlayVisualState() {
    // 显示暂停按钮，隐藏播放按钮
    const pauseOverlay = this.element.querySelector('.pause-overlay')
    if (pauseOverlay) {
      pauseOverlay.classList.remove('visible')
    }

    // 移除封面模糊效果
    const coverImage = this.element.querySelector('.vinyl-cover-image')
    if (coverImage) {
      coverImage.classList.remove('blur-sm')
    }
  }

  updatePauseVisualState() {
    // 显示播放按钮，隐藏暂停按钮
    const pauseOverlay = this.element.querySelector('.pause-overlay')
    if (pauseOverlay) {
      pauseOverlay.classList.add('visible')
    }

    // 添加封面模糊效果
    const coverImage = this.element.querySelector('.vinyl-cover-image')
    if (coverImage) {
      coverImage.classList.add('blur-sm')
    }
  }

  // ========== 旋转动画 ==========

  startRotation() {
    const vinylCover = this.element.querySelector('.vinyl-cover-wrapper')
    if (!vinylCover) return

    const rotate = () => {
      if (!this.isPlaying) return

      this.currentRotation += 0.3
      vinylCover.style.transform = `translate(-50%, -50%) rotate(${this.currentRotation}deg)`

      this.rotationAnimationId = requestAnimationFrame(rotate)
    }

    this.rotationAnimationId = requestAnimationFrame(rotate)
  }

  stopRotation() {
    if (this.rotationAnimationId) {
      cancelAnimationFrame(this.rotationAnimationId)
      this.rotationAnimationId = null
    }
  }

  // ========== 进度更新 ==========

  updateProgress() {
    const audio = this.element.querySelector('[data-vinyl-player-target="audio"]')
    const progressCircle = this.element.querySelector('#progressCircle')

    if (!audio || !audio.duration || !progressCircle) return

    const progress = (audio.currentTime / audio.duration) * 100
    const offset = this.circumference * (1 - progress / 100)

    progressCircle.style.strokeDashoffset = offset
  }

  onAudioEnded() {
    this.isPlaying = false
    this.stopRotation()
    this.updatePauseVisualState()

    // 重置进度环
    const progressCircle = this.element.querySelector('#progressCircle')
    if (progressCircle) {
      progressCircle.style.strokeDashoffset = this.circumference
    }
  }
}
