/**
 * 設定されている値をセットする
 * 
 * 作成日：2025/10/01
 */

import { changeCondition } from "./chengeCondition";
import { checkChangeRowNumber, checkConditionRowNumber } from "./countRow";

/**
 * 条件値をセットする
 * @param {object} $ jQuery
 * @param {number} num 設定の行数
 * @param {object} conf 条件値の設定
 * @author 髙井
 * 作成日： 2025/10/1 
 */
export const setConditions = async ($, num, conf, resp) => {
    // 検索条件セットト
    $(`.field-control-settings:eq(${num}) input#field-and-or-${conf.criteria}-${num}`).attr('checked', true).prop('checked', true).change();

    const CONDITION_ROW_NUM = conf.condition_field.length

    // 1つ目の設定をセット
    $(`.field-control-settings:eq(${num}) .field-control-condition-table tr:eq(0) .condition-field`).val(conf.condition_field[0].field).change(await changeCondition($, $(`.field-control-settings:eq(${num}) .field-control-condition-table tr:eq(0)`), conf.condition_field[0].field, resp));
    $(`.field-control-settings:eq(${num}) .field-control-condition-table tr:eq(0) .condition`).val(conf.condition_field[0].condition);
    $(`.field-control-settings:eq(${num}) .field-control-condition-table tr:eq(0) .condition-value`).val(conf.condition_field[0].value).change();

    // 条件設定が2以上の時、ループで入れる
    for (let i = 1; i < CONDITION_ROW_NUM; i++) {
        const conditionConfig = conf.condition_field[i]
        $(`.field-control-settings:eq(0) .field-control-condition-table tr:eq(0)`).clone(true).insertAfter($(`.field-control-settings:eq(${num}) .field-control-condition-table tr:eq(${i - 1})`))
        $(`.field-control-settings:eq(${num}) .field-control-condition-table tr:eq(${i}) .condition-field`).val(conditionConfig.field).change(await changeCondition($, $(`.field-control-settings:eq(${num}) .field-control-condition-table tr:eq(${i})`), conf.condition_field[i].field, resp));
        $(`.field-control-settings:eq(${num}) .field-control-condition-table tr:eq(${i}) .condition`).val(conditionConfig.condition);
        $(`.field-control-settings:eq(${num}) .field-control-condition-table tr:eq(${i}) .condition-value`).val(conditionConfig.value).change();
    }

    checkConditionRowNumber($(`.field-control-settings:eq(${num}) .field-control-condition-table tr`).length, $(`.field-control-settings:eq(${num}) .field-control-condition-table tr`))
}


/**
 * 変更フィールドをセットする
 * @param {object} $ jQuery
 * @param {number} num 設定の数
 * @param {object} conf 設定
 * @author 髙井
 * 作成日：2025/10/1
 */
export const setChangeFields = async ($, num, conf) => {
    const CHANGE_ROW_NUM = conf.targetfield.length;

    $(`.field-control-settings:eq(${num}) .field-change-table tr:eq(0) .change-field`).val(conf.targetfield[0].field).change();

    if (conf.targetfield[0].required) {
        $(`.field-control-settings:eq(${num}) .field-change-table tr:eq(0) #required-${num}-0`).attr('checked', true).prop('checked', true).change()
    }

    // 変更するフィールドが2個以上の時、ループで入れる
    for (let i = 1; i < CHANGE_ROW_NUM; i++) {
        const changeCondition = conf.targetfield[i]
        const clone = $('.field-control-settings:eq(0) .field-change-table tr:eq(0)').clone(true)
        clone.find(`#required-0-0`).attr({ 'name': `required-${num}-${i}`, id: `required-${num}-${i}` })
        clone.find(`label[for="required-0-0"]`).attr({ for: `required-${num}-${i}` })

        clone.insertAfter($(`.field-control-settings:eq(${num}) .field-change-table tr:eq(${i - 1})`))
        $(`.field-control-settings:eq(${num}) .field-change-table tr:eq(${i}) .change-field`).val(changeCondition.field).change();

        $(`.field-control-settings:eq(${num}) .field-change-table tr:eq(${i}) #required-${num}-${i}`).attr('checked', changeCondition.required).prop('checked', changeCondition.required).change()

    }
    checkChangeRowNumber($(`.field-control-settings:eq(${num}) .field-change-table tr`).length, $(`.field-control-settings:eq(${num}) .field-change-table tr`))
}