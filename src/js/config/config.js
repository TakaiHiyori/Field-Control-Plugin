// CSSファイルをインポート
import '../../css/51-modern-default.css';
import '../../css/config.css';
import '../../css/multiple-select-style.css'

// JavaScriptファイルをインポート
import '../common/index.js';
import { escapeHtml } from '../common/escapeHtml';

import './htmlMessage';
import { authenticatePlugin } from '../Authorization/index.ts';

import { createErrorMessage } from './htmlMessage';
import { setConditions, setChangeFields } from './setDefault.js';
import { changeCondition } from './chengeCondition.js';
import { checkChangeRowNumber, checkConditionRowNumber, checkRowNumber } from './countRow.js';
import { createChangeFieldHint } from './createHint.js';

jQuery.noConflict();

(async ($, PLUGIN_ID) => {
  'use strict';
  try {
    //===============================================================================認証=============================================================\\
    if (!PLUGIN_ID) throw new Error('プラグインIDを取得できませんでした');

    // 設定画面ではローディングを表示、プラグイン名の新規取得はスキップ（キャッシュのみで対応）
    const authResult = await authenticatePlugin(PLUGIN_ID, true, {
      useToast: true,
      useGroupedNotifications: false,
      showLoading: true,
      skipPluginNameFetch: true,
    });

    if (!authResult.success) {
      // 認証失敗時は画面機能を停止（必要に応じてUIを差し替え）
      //プラグインIDはキー中央部の32文字
      console.warn('プラグインの認証に失敗しました。設定画面の初期化を中断します。');
      const container = document.querySelector('.gaia-app-config') || document.body;
      if (container) {
        container.innerHTML = '<div style="padding:40px;text-align:center;background:#f8f9fa;border:1px solid #dc3545;border-radius:8px;margin:20px;color:#721c24;"><h2 style="color:#721c24;margin-bottom:16px;">認証エラー</h2><p>プラグインの認証に失敗したため、設定画面を利用できません。</p></div>';
      }
      return;
    }
    //=============================================================================認証ここまで=============================================================\\

    /** @type {string} 選択肢変更前の変更対象フィールドの値 */
    let targetField = ''

    /** @type {object} プラグインの設定情報 */
    const CONF = kintone.plugin.app.getConfig(PLUGIN_ID);

    /** @type {number} フィールド制御の設定数 */
    let Field_ROW_NUM = CONF.field_row_number ? Number(CONF.field_row_number) : 0;
    for (let i = 1; i < Field_ROW_NUM + 1; i++) {  //行数の数だけforループ
      //stringになっている設定をJSON配列に直す
      CONF['field_row' + i] = JSON.parse(CONF['field_row' + i]);

      if (CONF['field_row' + i].field && CONF['field_row' + i].type && CONF['field_row' + i].value) {
        //設定にfield、type、valueがあるとき、扱える値に変換する
        CONF['field_row' + i].condition_field = [{
          field: CONF['field_row' + i].field,
          condition: CONF['field_row' + i].type,
          value: CONF['field_row' + i].value
        }]

        //変更対象フィールドを変換
        for (let j = 0; j < CONF['field_row' + i].targetfield.length; j++) {
          CONF['field_row' + i].targetfield[j] = {
            field: CONF['field_row' + i].targetfield[j],
            required: CONF['field_row' + i].required === '0' ? false : true
          }
        }
      }
    }

    $(document).ready(() => {
      //フィールド情報の取得
      kintone.api(kintone.api.url('/k/v1/app/form/fields.json', true), 'GET', { app: kintone.app.getId() }, (resp) => {

        /**
         * 既に設定されている値をセット
         * @author 髙井
         * 
         * 修正日：2025/10/02 ver0.1.2
         */
        const setFieldDefault = async () => {
          for (let ti = 1; ti <= Field_ROW_NUM; ti++) {  //テーブル行数分forループ
            let clone = $('.field-control-settings').eq(0).clone(true); //1行目のクローンを生成

            //設定名を変更
            clone.find('.config-name').text(clone.find('.config-name').text() + ti)

            //inputタグ内のnameを変更
            clone.find('input[name="field-radio-0"]').each(function (index) {
              $(this).attr({ 'name': 'field-radio-' + (ti), 'id': `field-radio-${index}-${ti}` })
              $(this).next().attr({ 'for': `field-radio-${index}-${ti}` })
            })

            clone.find('input[name="field-and-or-0"]').each(function (index) {
              $(this).attr({ 'name': 'field-and-or-' + (ti), 'id': `field-and-or-${index}-${ti}` })
              $(this).next().attr({ 'for': `field-and-or-${index}-${ti}` })
            })

            clone.find('#required-0-0').attr({ 'name': `required-${ti}-0`, 'id': `required-${ti}-0` });
            clone.find('label[for="required-0-0"]').attr({ 'for': `required-${ti}-0` });

            clone.insertAfter(  //1行目のテーブルのクローンを挿入
              $('.field-control-settings').eq(ti - 1)  //ti=2の場合、.eq(1)(2行目)に挿入
            );

            // 動作を設定
            $(`.field-control-settings:eq(${ti}) .field-radio[value="${CONF['field_row' + ti].operation}"]`).attr('checked', true);

            //フィールド制御の条件の初期値を設定
            await setConditions($, ti, CONF['field_row' + ti], resp)

            //変更するフィールドの初期値を設定
            await setChangeFields($, ti, CONF['field_row' + ti])
          }
        };

        /**
         * フィールド制御設定テーブルのデフォルト値を設定
         * @author 髙井
         * 
         * 修正日：2025/10/02 ver0.1.2
         */
        const setDefault = async () => {
          if (Field_ROW_NUM > 0) {
            //文字条件書式の行数が0でない場合、既に設定されている値をセット
            await setFieldDefault();
          } else {
            //文字条件書式の行数が0より少ないとき、1つ目の設定を作成
            const clone = $('.field-control-settings').eq(0).clone(true); //1行目のクローンを生成

            //設定名を変更
            clone.find('.config-name').text(clone.find('.config-name').text() + '1')

            //inputのname、id　labeのforを変更
            clone.find('input[name="field-radio-0"]').each(function (index) {
              $(this).attr({ 'name': 'field-radio-1', 'id': `field-radio-${index}-1` })
              $(this).next().attr({ 'for': `field-radio-${index}-1` })
            })

            clone.find('input[name="field-and-or-0"]').each(function (index) {
              $(this).attr({ 'name': 'field-and-or-1', 'id': `field-and-or-${index}-1` })
              $(this).next().attr({ 'for': `field-and-or-${index}-1` })
            })

            clone.find('#required-0-0').attr({ 'name': `required-1-0`, 'id': `required-1-0` });
            clone.find('label[for="required-0-0"]').attr({ 'for': `required-1-0` });

            clone.insertAfter($('.field-control-settings')).eq(0);  //1行目に1行目のクローンを挿入

            //動作条件と変更フィールドの設定数を数える
            checkConditionRowNumber($('.field-control-settings:eq(1) .field-control-condition-table tr').length, $('.field-control-settings:eq(1) .field-control-condition-table tr'))
            checkChangeRowNumber($('.field-control-settings:eq(1) .field-change-table tr').length, $('.field-control-settings:eq(1) .field-change-table tr'))
          }

          //設定数を数える
          checkRowNumber($);
        };

        /**
         * ドロップダウンを設定
         * @author 髙井
         * 
         * 修正日：2025/10/02 ver0.1.2
         */
        const setDropdown = () => {
          //動作条件フィールドに「ユーザー」「組織」「グループ」を設定
          $('.field-control-settings:eq(0) .field-control-condition-table tr:eq(0) .condition-field').append(
            $('<optgroup>').attr({ 'label': 'カテゴリー --ログインユーザー--', 'id': 'OTHER' }).append(
              `<option value="loginUser">ユーザー</option>
            <option value="loginOrganization">組織</option>
            <option value="loginGroup">グループ</option>`
            ),
          );  //動作条件フィールドに挿入

          /** @type {object} 動作条件のオプション */
          const conditionsField = {
            RADIO_BUTTON: $('<optgroup>').attr({ 'label': 'カテゴリー --ラジオボタン--', 'id': 'RADIO_BUTTON' }),
            CHECK_BOX: $('<optgroup>').attr({ 'label': 'カテゴリー --チェックボックス--', 'id': 'CHECK_BOX' }),
            MULTI_SELECT: $('<optgroup>').attr({ 'label': 'カテゴリー --複数選択--', 'id': 'MULTI_SELECT' }),
            DROP_DOWN: $('<optgroup>').attr({ 'label': 'カテゴリー --ドロップダウン--', 'id': 'DROP_DOWN' }),
          }

          /** @type {object} 変更フィールドのオプション */
          const changeField = {
            SINGLE_LINE_TEXT: $('<optgroup>').attr({ 'label': 'カテゴリー --文字列(1行)--', 'id': 'SINGLE_LINE_TEXT' }),
            MULTI_LINE_TEXT: $('<optgroup>').attr({ 'label': 'カテゴリー --文字列(複数行)--', 'id': 'MULTI_LINE_TEXT' }),
            RICH_TEXT: $('<optgroup>').attr({ 'label': 'カテゴリー --リッチエディター--', 'id': 'RICH_TEXT' }),
            NUMBER: $('<optgroup>').attr({ 'label': 'カテゴリー --数値--', 'id': 'NUMBER' }),
            CALC: $('<optgroup>').attr({ 'label': 'カテゴリー --計算--', 'id': 'CALC' }),
            CHECK_BOX: $('<optgroup>').attr({ 'label': 'カテゴリー --チェックボックス--', 'id': 'CHECK_BOX' }),
            RADIO_BUTTON: $('<optgroup>').attr({ 'label': 'カテゴリー --ラジオボタン--', 'id': 'RADIO_BUTTON' }),
            MULTI_SELECT: $('<optgroup>').attr({ 'label': 'カテゴリー --複数選択--', 'id': 'MULTI_SELECT' }),
            DROP_DOWN: $('<optgroup>').attr({ 'label': 'カテゴリー --ドロップダウン--', 'id': 'DROP_DOWN' }),
            DATE: $('<optgroup>').attr({ 'label': 'カテゴリー --日付--', 'id': 'DATE' }),
            TIME: $('<optgroup>').attr({ 'label': 'カテゴリー --時刻--', 'id': 'TIME' }),
            DATETIME: $('<optgroup>').attr({ 'label': 'カテゴリー --日時--', 'id': 'DATETIME' }),
            FILE: $('<optgroup>').attr({ 'label': 'カテゴリー --添付ファイル--', 'id': 'FILE' }),
            LINK: $('<optgroup>').attr({ 'label': 'カテゴリー --リンク--', 'id': 'LINK' }),
            USER_SELECT: $('<optgroup>').attr({ 'label': 'カテゴリー --ユーザー選択--', 'id': 'USER_SELECT' }),
            GROUP_SELECT: $('<optgroup>').attr({ 'label': 'カテゴリー --グループ選択--', 'id': 'GROUP_SELECT' }),
            ORGANIZATION_SELECT: $('<optgroup>').attr({ 'label': 'カテゴリー --組織選択--', 'id': 'ORGANIZATION_SELECT' }),
            LOOKUP: $('<optgroup>').attr({ 'label': 'カテゴリー --ルックアップ--', 'id': 'LOOKUP' }),
          }

          //アプリのフィールド要素の獲得
          for (const key in resp.properties) {

            /** @type {object} 各フィールドの情報 */
            const prop = resp.properties[key];
            /** @type {object} オプションタグ */
            const $option = $('<option>');

            switch (prop.type) {  //プロパティ内のフィールドタイプ
              case 'RADIO_BUTTON':  //ラジオボタン
              case 'DROP_DOWN':   //ドロップダウン
              case 'CHECK_BOX':  //チェックボックス
              case 'MULTI_SELECT':  //複数選択の時
                $option.attr({ 'value': escapeHtml(prop.code), 'class': 'option-level-1' }).text(escapeHtml(prop.label));
                conditionsField[prop.type].append($option.clone());
                changeField[prop.type].append($option.clone())
                break;

              case 'SINGLE_LINE_TEXT':  //文字列(1行)
              case 'NUMBER':  //数字
              case 'CALC':  //計算
              case 'MULTI_LINE_TEXT':  //文字列(複数)
              case 'DATE':  //日付
              case 'DATETIME':  //日時
              case 'FILE': //添付ファイル
              case 'LINK': //リンク
              case 'RICH_TEXT': //リッチエディタ
              case 'ORGANIZATION_SELECT': //組織選択
              case 'GROUP_SELECT': //グループ選択
              case 'USER_SELECT': //ユーザー選択
              case 'TIME':  //時刻
                $option.attr({ 'value': escapeHtml(prop.code), 'class': 'option-level-1' }).text(escapeHtml(prop.label));  //表示をラベルに設定
                if (prop.lookup === undefined) {
                  //対象のフィールドがルックアップではない時、対象のフィールドと同じフィールドタイプのオプショングループに入れる
                  changeField[prop.type].append($option.clone())
                } else {
                  //対象フィールドがルックアップの時、オプションるぐーぷのLOOKUPにオプションを入れる
                  changeField.LOOKUP.append($option.clone())
                }
                break;

              default:
                break;
            }
          }

          for (const field in changeField) {
            if (conditionsField[field] !== undefined) {
              //オプショングループに対象のフィールドタイプがあるとき
              if (conditionsField[field][0].children.length !== 0) {
                //オプショングループ内にオプションが入っているとき、条件フィールドに追加する
                $('.field-control-settings:eq(0) .field-control-condition-table tr:eq(0) .condition-field').append(conditionsField[field].clone());  //動作条件フィールドに挿入

              }
            }

            if (changeField[field][0].children.length !== 0) {
              //オプショングループ内にオプションが入っているとき、変更フィールドに追加する
              $('.field-control-settings:eq(0) .field-change-table tr:eq(0) .change-field').append(changeField[field].clone());  //変更フィールドに挿入
            }
          }

          //フィールド制御設定の行のデフォルトを設定する。
          setDefault();
        };

        //動作条件フィールドが変更されたとき
        $('.condition-field').change(async function () {
          await changeCondition($, $(this).parents('tr'), $(this).val(), resp);
        })

        //設定を増やすボタンクリックしたときき
        $('.addList').click(function () {

          /** @type {number} 設定の数*/
          const field_num = $('.field-control-settings').length;

          /** @type {object} 0行目の設定のクローン */
          const clone = $('.field-control-settings').eq(0).clone(true);

          //設定名を変更する
          clone.find('.config-name').text(clone.find('.config-name').text() + field_num)

          //inputのname、id　labeのforを変更
          clone.find('input[name="field-radio-0"]').each(function (index) {
            $(this).attr({ 'name': 'field-radio-' + (field_num), 'id': `field-radio-${index}-${field_num}` })
            $(this).next().attr({ 'for': `field-radio-${index}-${field_num}` })
          })

          clone.find('input[name="field-and-or-0"]').each(function (index) {
            $(this).attr({ 'name': 'field-and-or-' + (field_num), 'id': `field-and-or-${index}-${field_num}` })
            $(this).next().attr({ 'for': `field-and-or-${index}-${field_num}` })
          })

          clone.find('input[name="required-0-0"]').attr({ name: `required-${field_num}-0`, 'id': `required-${field_num}-0` });
          clone.find('label[for="required-0-0"]').attr({ 'for': `required-${field_num}-0` });

          //最後の設定の下に設定を増やす
          clone.insertAfter($('.field-control-settings:last'))

          //行数チェック
          checkRowNumber($);
        });

        // 設定を削除ボタンをクリックたとき
        $('.removeList').click(function () {

          //既に選択されていていた変更対象のフィールドを選択可能にする
          for (let i = 0; i < $(this).parent().parent().find('.change-field').length; i++) {
            targetField = $(this).parent().parent().find('.change-field')[i].value
            for (let i = 0; i < $('.change-field').length; i++) {
              $(`.change-field:eq(${i}) option[value="${targetField}"]`).attr('disabled', false);
            }
          }

          //設定の削除
          $(this).parents('details').remove();

          /** @type {number} 削除後の設定の数 */
          const field_num = $('.field-control-settings').length;

          //設定の数分ループ
          for (let i = 1; i <= field_num; i++) {
            //設定名を変更
            $(`.field-control-settings:eq(${i}) .config-name`).text($(`.field-control-settings:eq(${i}) .config-name`).text().replace(/[0-9]$/, '') + i);

            //inputのname、id labeのforを変更
            $(`.field-control-settings:eq(${i}) input[name^=field-radio-]`).each(function (index) {
              $(this).attr({ name: 'field-radio-' + i, id: `field-radio-${index}-${i}` })
              $(this).next('for', `field-radio-${index}-${i}`)
            })

            $(`.field-control-settings:eq(${i}) input[name^=field-and-or-]`).each(function (index) {
              $(this).attr({ name: 'field-and-or-' + i, id: `field-and-or-${index}-${i}` })
              $(this).next('for', `field-and-or-${index}-${i}`)
            })

            for (let j = 0; j < $(`.field-control-settings:eq(${i}) .field-change-table tr`).length; j++) {
              $(`.field-control-settings:eq(${i}) .field-change-table tr:eq(${j}) input[type="checkbox"]`).attr({ name: `required-${i}-${j}`, id: `required-${i}-${j}` });
              $(`.field-control-settings:eq(${i}) .field-change-table tr:eq(${j}) input[type="checkbox"]`).next().attr('for', `required-${i}-${j}`);
            }
          }

          //行数チェック
          checkRowNumber($);
        });

        // 条件を増やすボタンをクリックしたとき
        $('.add-condition').click(function () {
          /** @type {object} 増やす条件設定のクローンを作成 */
          const clone = $('.field-control-settings:eq(0) .field-control-condition-table tr:eq(0)').clone(true);

          clone.find('.condition-value-area').empty();

          clone.insertAfter($(this).parent().parent());

          checkConditionRowNumber($(this).parents('table').find('tr').length, $(this).parents('table').find('tr'))
        })

        // 条件を減らすボタンをクリックしたとき
        $('.remove-condition').click(function () {
          /** @type {object} 削除ボタンが押されたテーブル */
          const $row = $(this).parents('table').find('tr')
          $(this).parent().parent().remove();

          checkConditionRowNumber($row.length - 1, $row)
        })

        //変更フィールドを増やすボタンをクリックしたとき
        $('.add-target').click(function () {
          /** @type {object} 設定0こ目の変更フィールド0行目の設定をクローンする */
          const clone = $('.field-control-settings:eq(0) .field-change-table tr:eq(0)').clone(true);

          /** @type {string} チェックボックスのID */
          const checkId = $(this).parent().parent().find('input[name^=required-]').prop('id').replace(/[0-9]$/, '')
          /** @type {number} 設定の行数 */
          const num = $(this).parents('table').find('tr').length;

          clone.find('input[name^=required-]').attr({ name: checkId + num, id: checkId + num });
          clone.find('label[for^=required-]').attr({ for: checkId + num });

          clone.insertAfter($(this).parent().parent())
          checkChangeRowNumber($(this).parents('table').find('tr').length, $(this).parents('table').find('tr'))
        })

        //変更フィールドを減らすボタンをクリックしたとき
        $('.remove-target').click(function () {
          /** @type {string} チェックボックスのID */
          const checkId = $(this).parent().parent().find('input[name^=required-]').prop('id').replace(/[0-9]$/, '')
          /** @type {object} 削除ボタンが押されたテーブル */
          const $row = $(this).parents('table').find('tr');

          targetField = $(this).parent().parent().find('.change-field')[0].value

          $(this).parent().parent().remove();

          for (let i = 0; i < $('.change-field').length; i++) {
            $(`.change-field:eq(${i}) option[value="${targetField}"]`).attr('disabled', false);
          }
          /**  @type {number} 設定の行数 */
          const num = $(this).parents('table').find('tr').length;

          for (let i = 0; i < num; i++) {
            clone.find('input[name^=required-]').attr({ name: checkId + i, id: checkId + i, checked: false }).prop('checked', false).change();
            clone.find('label[for^=required-]').attr({ for: checkId + i });
          }
          checkChangeRowNumber($row.length - 1, $row)
        })

        //変更対象フィールドが変更されたとき、その値を選択不可にする
        $('.change-field').off('click').click(function () {
          targetField = $(this)[0].value
        }).off('change').change(function () {
          for (let i = 0; i < $('.change-field').length; i++) {
            $(`.change-field:eq(${i}) option[value="${targetField}"]`).attr('disabled', false);
            if ($(this).val() !== '') {
              $(`.change-field option[value="${$(this).val()}"]`).attr('disabled', true);
            }
          }
          $(this).find(`option[value="${$(this)[0].value}"]`).attr('disabled', false);
        })

        /**
         * 入力された値の獲得
         * @param {*} type テーブル名
         * @param {*} num 行数
         * @returns {object} 設定された内容を返す
         * @author 髙井
         * 
         * 修正日：2025/10/02 ver0.1.2
         */
        const getValues = (num) => {
          /** @type {string} フィールド制御の動作の設定 */
          const operating = $(`.field-control-settings:eq(${num}) input[name="field-radio-${num}"]:checked`).val()

          /** @type {Array} 動作条件 */
          const condition_field = [];
          /** @type {Array} 変更フィールド */
          const targetField = [];

          /** @type {number} 動作条件の設定数 */
          let conditionRow = $(`.field-control-settings:eq(${num}) .field-control-condition-table tr`).length
          for (let i = 0; i < conditionRow; i++) {
            if ($(`.field-control-settings:eq(${num}) .field-control-condition-table tr:eq(${i}) .condition-field`).val() === '') {
              //動作条件フィールドに値が設定されていないとき
              if (conditionRow !== 1) {
                //動作条件の設定数が1ではないとき、動作条件が入力されていない行を削除
                $(`.field-control-settings:eq(${num}) .field-control-condition-table tr:eq(${i}) .remove-condition`).click()
              }
              conditionRow--;
              i--
            } else {
              //動作条件フィールドが設定されているとき、動作条件フィールド、動作条件、動作条件の値を取得する
              condition_field.push({
                field: $(`.field-control-settings:eq(${num}) .field-control-condition-table tr:eq(${i}) .condition-field`).val(),
                condition: $(`.field-control-settings:eq(${num}) .field-control-condition-table tr:eq(${i}) .condition`).val(),
                value: $(`.field-control-settings:eq(${num}) .field-control-condition-table tr:eq(${i}) .condition-value`).val(),
              })
            }
          }
          //残りの行数を数える
          checkConditionRowNumber(conditionRow, $(`.field-control-settings:eq(${num}) .field-control-condition-table tr`));

          /** @type {number} 変更対象フィールドの設定数 */
          let targetRow = $(`.field-control-settings:eq(${num}) .field-change-table tr`).length
          for (let i = 0; i < targetRow; i++) {
            if ($(`.field-control-settings:eq(${num}) .field-change-table tr:eq(${i}) .change-field`).val() === '') {
              //変更対象フィールドが設定されていないとき
              if (targetRow !== 1) {
                //変更フィールドの設定数が1ではないとき、変更対象フィールドが入力されていない行を削除
                $(`.field-control-settings:eq(${num}) .field-change-table tr:eq(${i}) .remove-target`).click()
              }
              targetRow--;
              i--;
            } else {
              //変更対象フィールドが設定されているとき、変更対象フィールドと、必須条件にするか否かを取得
              targetField.push({
                field: $(`.field-control-settings:eq(${num}) .field-change-table tr:eq(${i}) .change-field`).val(),
                required: $(`.field-control-settings:eq(${num}) .field-change-table tr:eq(${i}) input[name^=required-]`).prop('checked')
              })
            }
          }

          //取得した設定を返す
          return {
            'operation': operating, //指定動作を獲得
            'criteria': $(`.field-control-settings:eq(${num}) input[name="field-and-or-${num}"]:checked`).val(), //and,or条件
            'condition_field': condition_field,  //動作条件フィールドを獲得
            'targetfield': targetField,  //変更するフィールド
          };

        };

        /**
         * 必要項目が設定されているかをちぇくする
         * @param {object} config  設定内容
         * @author 髙井
         * 
         * 修正日：2025/10/02 ver0.1.2
         */
        const checkConfigSearchValue = (config) => {
          /** @type {number} 設定の数 */
          const field_row_num = Number(config.field_row_number);
          if (field_row_num === 0) {
            //設定の数が0この時、エラーを返す
            throw new Error(createErrorMessage('0'));
          }
          for (let i = 1; i <= field_row_num; i++) {
            const field = JSON.parse(config['field_row' + i]);
            if (field.condition_field.length === 0) {
              //動作条件フィールドが設定されていないとき、エラーを返す
              throw new Error(createErrorMessage('1', i));
            }
            if (field.targetfield.length === 0) {
              //変更対象フィールドが設定されていないときエラーを返すす
              throw new Error(createErrorMessage('2', i));
            }
          }
        };


        /**
         * 設定された値を保存する
         * @returns {object} 設定された値
         * @author 髙井
         * 
         * 修正日：2025/10/02 ver0.1.2
         */
        const createConfig = () => {
          /** @type {object} 設定内容を保存する */
          const config = {};
          /** @type {number} 設定の数 */
          let field_row_num = $('.field-control-settings').length - 1;  //フィールド制御設定の行数-1を獲得
          for (let cd = 1; cd <= field_row_num; cd++) {  //行数-1行回forループを回す
            /** @type {object} cd行目の設定内容 */
            const field = getValues(cd);
            if (field.condition_field.length === 0 && field.targetfield.length === 0) {
              //変更条件、変更対象フィールドが設定されていない場合
              if (field_row_num !== 1) {
                //設定の数が1でないとき、設定を削除
                $(`.field-control-settings:eq(${cd}) .removeList`).click();  //その行の削除
              }
              field_row_num -= 1;  //フィールド制御設定の行数-1
              cd--;  //ループ回数-1
              continue;
            }
            config['field_row' + cd] = JSON.stringify(field);  //その行の入力値を文字列として確定
          }
          config.field_row_number = String(field_row_num);  //行数を文字列として獲得
          return config; //設定が入力されている行を獲得する
        };

        $('#cf-submit').click(() => {  //保存が押されたとき
          try {
            /** @type {object} 取得した設定内容 */
            const config = createConfig();  //入力された値を獲得

            //エラー文の作成
            checkConfigSearchValue(config);
            kintone.plugin.app.setConfig(config);  //プラグインの設定に入力値をセットする
          } catch (error) {//エラーの場合
            alert(error.message);  //エラーメッセージの表示
            console.error(error.name)
            console.error(error.message)
            console.error(error.stack)
          }
        });

        // Cancel
        $('#cf-cancel').click(() => {  //キャンセルボタンが押された場合
          window.history.back();  //ウィンドウが1つ戻る
        });
        setDropdown();  //ドロップダウンの設定

        //=======================================================================クリアボタンを押したとき=================================================================//
        //クリアボタンをクリック時、入力項目をクリアする
        $('.clear').click(function () {
          /** @type {object} クリアボタンが押された設定のdom */
          const details = $(this).parents('details');

          details.find('input[value="0"]').attr('checked', true).prop('checked', true).change();

          details.find('.field-control-condition-table tr:not(:first-child)').remove();
          details.find('.field-control-condition-table tr:first-child .condition-field').val('').change();
          details.find('.field-control-condition-table tr:first-child .condition').val('match').change();
          checkConditionRowNumber(details.find('.field-control-condition-table tr').length, details.find('.field-control-condition-table tr'))

          //クリアボタンを押した設定内の変更対象フィールドを選択可能にする
          for (let i = 0; i < details.find('.change-field').length; i++) {
            targetField = details.find('.change-field')[i].value
            for (let i = 0; i < $('.change-field').length; i++) {
              $(`.change-field:eq(${i}) option[value="${targetField}"]`).attr('disabled', false);
            }
          }
          details.find('.field-change-table tr:not(:first-child)').remove();
          details.find('.field-change-table tr:first-child .change-field').val('').change();
          const checkId = details.find('.field-change-table tr:first-child input[name^=required-]').prop('id').replace(/[0-9]$/, '')
          details.find('.field-change-table tr:first-child input[name^=required-]').attr({ name: checkId + '0', id: checkId + '0', checked: false }).prop('checked', false).change();
          details.find('.field-change-table tr:first-child labelt[for^=required-]').attr({ for: checkId + '0' });
          checkChangeRowNumber(details.find('.field-change-table tr').length, details.find('.field-change-table tr'))
        })
        //===================================================================クリアボタンを押したときここまで=================================================================//
        
        //======================================================================ヒントを表示==================================================================//
        $('body').click(function (e) {
          createChangeFieldHint($, e)
        });
        //===================================================================ヒントを表示ここまで=================================================================//
        
        //======================================================================カードを開いたり閉じたりする==================================================================//

        /** @type {boolean} 設定が開いたときの判定 */
        let isAnimating = false;

        //設定が開くところがクリックされたとき
        $('summary').off('click').click((e) => {
          e.preventDefault();

          //設定が開いている設定がtrueの時、動作を終わる
          if (isAnimating) return;
          isAnimating = true;

          if (e.target.className.indexOf("removeList") !== -1) {
            //クリックされたところが「設定を削除する」ボタンをクリックしたとき、設定を開く判定をfalseにする
            removeDetails(e.target)
            isAnimating = false;
            return;
          }

          if (e.target.className !== 'open-details') {
            //開くボタンを押したとき、設定を開く設定をfalseにする
            isAnimating = false;
            return
          }

          /** @type {object}  */
          const details = e.target.closest('details')
          /** @type {object}  */
          const content = e.target.parentNode.nextElementSibling

          if (!details.open) {
            e.target.innerText = '閉じる'
            // 開く
            details.setAttribute('open', '');
            const height = content.scrollHeight;
            content.style.height = '0px';
            content.style.overflow = 'hidden';
            content.style.opacity = 0;
            setTimeout(() => {
              content.style.transition = 'height 0.4s cubic-bezier(0.4,0,0.2,1), opacity 0.4s';
              content.style.height = height + 'px';
              content.style.opacity = 1;
            }, 10);
            setTimeout(() => {
              content.style.transition = '';
              content.style.height = 'auto';
              content.style.overflow = 'visible';
              isAnimating = false;
            }, 410);
          } else {
            e.target.innerText = '開く'
            // 閉じる
            const height = content.scrollHeight;
            content.style.transition = 'height 0.4s cubic-bezier(0.4,0,0.2,1), opacity 0.4s';
            content.style.height = height + 'px';
            content.style.overflow = 'hidden';
            setTimeout(() => {
              content.style.height = '0px';
              content.style.opacity = 0;
            }, 10);
            setTimeout(() => {
              content.style.transition = '';
              details.removeAttribute('open');
              isAnimating = false;
            }, 410);
          }
        });
      });
    });
    //==================================================================カードを開いたり閉じたりするここまで==================================================================//
  
  } catch (error) {
    console.error('設定画面の認証処理でエラー:', error);
    const container = document.querySelector('.gaia-app-config') || document.body;
    if (container) {
      container.innerHTML = '<div style="padding:40px;text-align:center;background:#f8f9fa;border:1px solid #dc3545;border-radius:8px;margin:20px;color:#721c24;"><h2 style="color:#721c24;margin-bottom:16px;">認証処理エラー</h2><p>ページを再読み込みしてください。</p></div>';
    }
  }
})(jQuery, kintone.$PLUGIN_ID);