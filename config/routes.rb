Rails.application.routes.draw do
  get "player/milifm"

  # 分享播放页面
  get "player/share", to: "player#share", as: :player_share

  # API 路由：获取歌曲列表
  get "api/songs", to: "player#songs", as: :api_songs

  # API 路由：获取歌曲音频 URL
  get "api/songs/:id/audio", to: "player#song_audio", as: :api_song_audio

  # API 路由：获取歌曲基本信息
  get "api/songs/:id/info", to: "player#song_info", as: :api_song_info

  # API 路由：生成分享链接
  post "api/share", to: "player#create_share", as: :api_create_share

  # Reveal health status on /up that returns 200 if the app boots with no exceptions, otherwise 500.
  # Can be used by load balancers and uptime monitors to verify that the app is live.
  get "up" => "rails/health#show", as: :rails_health_check

  # Render dynamic PWA files from app/views/pwa/*
  get "service-worker" => "rails/pwa#service_worker", as: :pwa_service_worker
  get "manifest" => "rails/pwa#manifest", as: :pwa_manifest

  # Defines the root path route ("/")
  root "player#milifm"
end