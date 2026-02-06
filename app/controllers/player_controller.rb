require 'net/http'
require 'json'
require 'uri'

class PlayerController < ApplicationController
  # 外部歌曲 API 的基础 URL
  # 测试时使用本地模拟 API: /api/songs
  # 生产环境使用外部 API: https://api.example.com/songs
  SONG_API_BASE_URL = ENV.fetch('SONG_API_URL', 'http://localhost:3000/api/songs')

  def milifm
    # MVC: View - 初始状态不传递歌曲数据，显示空唱片
    # 歌曲数据将通过 API 异步加载
  end

  # 分享播放页面
  # 新的业务逻辑（分步加载）：
  # 1. 页面初始化：显示占位图，歌曲信息为空
  # 2. JS 调用 API 获取音频 URL
  # 3. JS 调用 API 获取歌曲基本信息并显示
  # URL格式: /player/share?id=5 (id 直接是 song_id)
  def share
    if params[:id].present? && params[:id] =~ /^\d+$/
      @song_id = params[:id]
      @valid_id = true
    else
      @valid_id = false
    end
  end

  # API 端点：生成分享链接
  # POST /api/share
  # 参数: song_id
  # 返回: { share_url: "http://...?id=5" }
  def create_share
    song_id = params[:song_id]

    if song_id.blank?
      render json: { error: "缺少 song_id 参数" }, status: :bad_request
      return
    end

    # 直接使用 song_id 作为分享链接的 id
    share_url = player_share_url(id: song_id)

    render json: {
      song_id: song_id.to_i,
      share_url: share_url
    }
  rescue => e
    render json: { error: "生成分享链接失败: #{e.message}" }, status: :internal_server_error
  end

  # API 端点：获取歌曲列表
  def songs
    render json: { songs: available_songs }
  end

  # API 端点：获取歌曲音频 URL
  # GET /api/songs/:id/audio
  def song_audio
    # 模拟的歌曲音频库
    audio_urls = [
      "https://aqqmusic.tc.qq.com/C400000qqas91NqBEM.m4a?guid=2044384204&vkey=430CA58EC57F819475C90FE2AAEEAE7E4B5241487C05065203FACC63EFC16786AEE90A494655FC6169D590910919B5F030F1BBEC92E1D60C__v2b932ba3&uin=&fromtag=123032",
      "https://aqqmusic.tc.qq.com/C400000qqas91NqBEM.m4a?guid=2044384204&vkey=430CA58EC57F819475C90FE2AAEEAE7E4B5241487C05065203FACC63EFC16786AEE90A494655FC6169D590910919B5F030F1BBEC92E1D60C__v2b932ba3&uin=&fromtag=123032",
      "https://aqqmusic.tc.qq.com/C400000qqas91NqBEM.m4a?guid=2044384204&vkey=430CA58EC57F819475C90FE2AAEEAE7E4B5241487C05065203FACC63EFC16786AEE90A494655FC6169D590910919B5F030F1BBEC92E1D60C__v2b932ba3&uin=&fromtag=123032"
    ]

    song_id = params[:id].to_i

    # 模拟网络延迟
    sleep(rand(0.2..0.8))

    render json: {
      id: song_id,
      audio_url: audio_urls[song_id % audio_urls.length],
      quality: "128kbps",
      format: "m4a"
    }
  end

  # API 端点：获取歌曲基本信息
  # GET /api/songs/:id/info
  def song_info
    # 模拟的歌曲库
    mock_songs = [
      { title: "晴天", artist: "周杰伦", cover_image: "https://picsum.photos/300/300?random=1" },
      { title: "七里香", artist: "周杰伦", cover_image: "https://picsum.photos/300/300?random=2" },
      { title: "告白气球", artist: "周杰伦", cover_image: "https://picsum.photos/300/300?random=3" },
      { title: "海阔天空", artist: "Beyond", cover_image: "https://picsum.photos/300/300?random=5" },
      { title: "平凡之路", artist: "朴树", cover_image: "https://picsum.photos/300/300?random=6" },
      { title: "起风了", artist: "买辣椒也用券", cover_image: "https://picsum.photos/300/300?random=7" },
      { title: "稻香", artist: "周杰伦", cover_image: "https://picsum.photos/300/300?random=8" },
      { title: "后来", artist: "刘若英", cover_image: "https://picsum.photos/300/300?random=9" },
      { title: "十年", artist: "陈奕迅", cover_image: "https://picsum.photos/300/300?random=10" }
    ]

    song_id = params[:id].to_i
    song_data = mock_songs[(song_id - 1) % mock_songs.length]

    # 模拟网络延迟
    sleep(rand(0.3..1.0))

    render json: {
      id: song_id,
      title: song_data[:title],
      artist: song_data[:artist],
      cover_image: song_data[:cover_image],
      album: "模拟专辑",
      duration: rand(180..300),
      source: "mock_info_api"
    }
  end

  private

  # 模拟歌曲数据库
  # 实际应用中应该从数据库查询
  def available_songs
    [
      {
        id: 1,
        title: "第一首歌",
        artist: "艺术家1",
        audio_url: "https://aqqmusic.tc.qq.com/C400000qqas91NqBEM.m4a?guid=2044384204&vkey=CD1BAA018EFD92EBDAC0A4130E05959F29A23BDACFB42C7E74A24C01A37F0791F8884B2F229BF78CD95E65D2D1D7E34AACC0ECA53C276032__v21ea05d07&uin=&fromtag=123032",
        cover_image: "https://im1.book.com.tw/image/getImage?i=https://www.books.com.tw/img/CN1/789/45/CN17894522.jpg&v=68f60f2fk&w=348&h=348"
      },
      {
        id: 2,
        title: "第二首歌",
        artist: "艺术家2",
        audio_url: "https://aqqmusic.tc.qq.com/C400000qqas91NqBEM.m4a?guid=2044384204&vkey=CD1BAA018EFD92EBDAC0A4130E05959F29A23BDACFB42C7E74A24C01A37F0791F8884B2F229BF78CD95E65D2D1D7E34AACC0ECA53C276032__v21ea05d07&uin=&fromtag=123032",
        cover_image: ""
      }
    ]
  end

  # 根据ID查找歌曲
  # 优先从外部API获取，失败时降级到本地数据
  def find_song_by_id(song_id)
    # 尝试从外部API获取歌曲信息
    song = fetch_song_from_api(song_id)
    return song if song.present?

    # API失败时降级到本地数据
    song = available_songs.find { |s| s[:id] == song_id }
    song || { title: "未知歌曲", artist: "未知艺术家", cover_image: "", audio_url: "" }
  end

  # 从外部API获取歌曲信息
  def fetch_song_from_api(song_id)
    uri = URI("#{SONG_API_BASE_URL}/#{song_id}")

    response = Net::HTTP.start(uri.hostname, uri.port,
                               use_ssl: uri.scheme == 'https',
                               read_timeout: 5,
                               open_timeout: 5) do |http|
      request = Net::HTTP::Get.new(uri)
      request['Accept'] = 'application/json'
      http.request(request)
    end

    if response.is_a?(Net::HTTPSuccess)
      data = JSON.parse(response.body, symbolize_names: true)
      # 假设API返回格式: { id: 1, title: "歌曲名", artist: "艺人名", cover_image: "...", audio_url: "..." }
      # 或者根据实际情况调整字段映射
      {
        id: song_id,
        title: data[:title] || data[:name] || "未知歌曲",
        artist: data[:artist] || data[:singer] || data[:artist_name] || "未知艺术家",
        cover_image: data[:cover_image] || data[:cover] || data[:album_cover] || "",
        audio_url: data[:audio_url] || data[:url] || data[:play_url] || ""
      }
    else
      Rails.logger.warn "歌曲API返回错误: #{response.code} - #{response.message}"
      nil
    end
  rescue JSON::ParserError => e
    Rails.logger.error "歌曲API返回JSON解析错误: #{e.message}"
    nil
  rescue => e
    Rails.logger.error "调用歌曲API失败: #{e.message}"
    nil
  end
end
