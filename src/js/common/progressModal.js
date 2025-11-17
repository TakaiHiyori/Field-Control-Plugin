 // モーダル/プログレスバーを表示する関数。使いたい場所の最初に記載。
 export function showLoadingModal() {
    // モーダルとプログレスバーを作成しておく関数。これはグローバル領域に書いておく
    const modalHtml = `
            <div id="ec2001_loadingModal" class="ec2001-modal">
              <div class="ec2001-modal-content">
                <div id="ec2001_progress_container">
                  <div class="ec2001-progress-bar" id="ec2001_progressBar"></div>
                </div>
                <p id="ec2001_progressText">... 0%</p>
              </div>
            </div>`;
    document.body.insertAdjacentHTML('beforeend', modalHtml);
  }

  // モーダル/プログレスバーを非表示にする関数。消したい場所に記載。try/catchを行っている場合、両方の処理に記載すること。
  // これを書かないとモーダルがかかりっぱなしになり、操作不能になる。
 export async function hideLoadingModal($) {
    $('#ec2001_loadingModal').remove()
  }

  // 進捗バーを更新する関数。(percentage)の中に0 ~ 100を入れて、上の二つの関数の間に書き、進捗を表示する。
 export const updateProgressBar = async (percentage, strings) => {
    const progressBar = document.getElementById('ec2001_progressBar');
    const progressText = document.getElementById('ec2001_progressText');
    progressBar.style.width = `${percentage}%`;
    progressText.textContent = `設定を取得中`;
  }