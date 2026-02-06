# 分享令牌模型
# 用于生成临时的、随机的分享链接
# 随机token与真实歌曲ID映射，有过期时间
class ShareToken < ApplicationRecord
  # Token有效期为1天
  EXPIRES_IN = 1.day

  # 生成随机token（大小写字母组合）
  def self.generate_unique_token
    loop do
      # 生成6位随机字母（大小写混合）
      token = SecureRandom.alphanumeric(6)
      # 确保唯一性
      break token unless exists?(token: token)
    end
  end

  # 创建新的分享令牌
  def self.create_for_song(song_id)
    create!(
      token: generate_unique_token,
      song_id: song_id,
      expires_at: Time.current + EXPIRES_IN
    )
  end

  # 查找有效的token
  def self.find_valid(token)
    find_by(token: token, expires_at: Time.current..)
  end

  # 检查是否过期
  def expired?
    expires_at < Time.current
  end
end
