require "test_helper"

class PlayerControllerTest < ActionDispatch::IntegrationTest
  test "should get milifm" do
    get player_milifm_url
    assert_response :success
  end
end
