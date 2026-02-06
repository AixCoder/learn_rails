class CreateShareTokens < ActiveRecord::Migration[7.2]
  def change
    create_table :share_tokens do |t|
      t.string :token
      t.integer :song_id
      t.datetime :expires_at

      t.timestamps
    end
  end
end
