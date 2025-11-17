import changeFieldConfig from '../../img/plugin-change-field.png';
import fieldConfig from '../../img/plugin-field-config.png';
import showTEL from '../../img/show-tel.png';
import hideTEL from '../../img/hide-tel.png';
import TELError from '../../img/tel-error.png';

/**
 * ヒントを表示する
 * @param {object} $ jQuery
 * @param {object} e クリックした場所
 * @author 髙井
 * 作成日：2025/10/15
 */
export const createChangeFieldHint = ($, e) => {
    const click = e.originalEvent.target
    if ($('#change_hint_modal').length === 0 && click.id === 'change-hint') {
        $('#change_hint_modal').remove()

        const modal = $(`
        <div id="change_hint_modal">
          <div id="change_hint1">
            <div class="hint-body">
                <div class="hint-text">
                    <span>【変更するフィールドを『入力可/表示状態なら必須』としたいとき】</span>
                </div>
                <div class="hint-images">
                    <div class="hint-image">
                        <div>
                            <span class="image-name">①プラグイン設定画面</span><br>
                            <span class="image-name">「必須項目にする」にチェックを入れる</span>
                        </div>
                        <div>
                            <img src="${changeFieldConfig}" title="プラグイン設定画面"/>
                        </div>
                    </div>
                    <div class="hint-image">
                        <div>
                            <span class="image-name">②フォームの設定</span><br>
                            <span class="image-name">「必須項目にする」にチェックを入れない</span>
                        </div>
                        <div>
                            <img src="${fieldConfig}" title="フォームの設定"/>
                        </div>
                    </div>
                </div>
                <div class="space"></div>
                <div class="hint-text">
                    <span>②のフィールド設定で「必須項目にする」にチェックを入れていると、保存時に変更フィールドが未入力とみなされ、入力不可/非表示状態でもエラーとなってしまいます。</span>
                </div>
            </div>
          </div>
        </div>`)

        $('body').append(modal);
        for (let i = 1; i < document.querySelectorAll('.change-field-help').length; i++) {
            if (e.target === document.querySelectorAll('.change-field-help')[i]) {
                const btn = $('.change-field-help:eq(' + i + ')');
                const offset = btn.offset();
                const btnHeight = btn.outerHeight();
                const btnWidth = btn.outerWidth();
                const modalWidth = modal.outerWidth();
                const modalHeight = modal.outerHeight();

                // 右側に表示（画面外にはみ出す場合は左側に）
                let left = offset.left + btnWidth + 8;
                // if (left + modalWidth > $(window).width()) {
                //   left = offset.left - modalWidth - 8;
                // }
                let top = offset.top;
                // if (top + (modalHeight / 2) > $(window).height()) {
                //   top = offset.top - modalHeight
                // }
                modal.css({
                    top: top,
                    left: left
                });

                break;
            }
        }
    } else if (!click.closest('#change_hint_modal')) {
        $('#change_hint_modal').remove()
    }
}