
/**
 * 設定数を数える
 * @param {object} $ jQuery
 * @author 髙井
 * 
 * 修正日：2025/10/02 ver 0.1.2 
 */
export const checkRowNumber = ($) => {
    if ($('.field-control-settings').length === 2) {
        //フィールド制御設定の条件が2つの時(デフォルトで2つある)、テーブルの削除ボタンを非表示
        $('.field-control-settings .removeList').eq(1).hide();
    } else {
        //フィールド制御設定の条件が3つ以上の時、削除ボタンを表示
        $('.field-control-settings .removeList').eq(1).show();  
    }
};

/**
 * 設定内の動作条件の数を数える
 * @param {number} num 動作条件の数 
 * @param {object} $row 数を数えている動作条件
 * @author 髙井
 * 作成日：2025/10/01
 */
export const checkConditionRowNumber = (num, $row) => {
    if (num === 1) {
        //条件設定の行数が1の時、削除ボタンを非表示
        $row.find('.remove-condition').hide()
    } else {
        //条件設定の行数が2以上の時、削除ボタンを表示
        $row.find('.remove-condition').show()
    }
}

/**
 *変更対象フィールドの数を数える
 * @param {number} num 変更対象フィールドの数
 * @param {object} $row 数を数えている変更対象フィールド
 * @author 髙井
 * 作成日：2025/10/01 
 */
export const checkChangeRowNumber = (num, $row) => {
    if (num === 1) {
        $row.find('.remove-target').hide()
    } else {
        $row.find('.remove-target').show()
    }
}