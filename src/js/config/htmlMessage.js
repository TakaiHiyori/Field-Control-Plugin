export const terms = {
    'ja': {
        'cf_field_title': 'フィールド制御設定',
        'cf_field_details_first_name': '設定',
        'cf_field_operation': '動作を指定',
        'cf_field_operation_explanation': '条件が満たされたときに行われる動作を選択してください。',
        'cf_field_column1_radio0': 'フィールドの非表示',
        'cf_field_column1_radio1': 'フィールドの入力不可',
        'cf_field_condition': '動作条件',
        'cf_field_condition_andor1': 'すべての条件を満たす',
        'cf_field_condition_andor2': 'いずれかの条件を満たす',
        'cf_field_condition_explanation': 'フィールド制御が動作する条件を設定してください。',
        'cf_field_column3_option1': '条件値を含む',
        'cf_field_column3_option2': '条件値を含まない',
        'cf_field_change': '変更フィールド',
        'cf_field_change_explanation1': '条件が満たされたとき、変更されるフィールドを選択してください。',
        'cf_field_change_explanation2': '・変更対象フィールドを必須項目にしたい場合、フォームの設定の「必須項目にする」を設定せずに、下の「必須項目にする」にチェックを入れてください。',
        'cf_field_change_explanation3': '・フォームの設定上で「必須項目にする」を設定していると、入力した内容が保存できない場合があります。',
        'cf_field_required': '必須項目にする',
        'cf_field_clear': 'クリア',
        'cf_field_setting_add_button': '＋ 設定を増やす',
        'cf_plugin_submit': '     保存   ',
        'cf_plugin_cancel': '  キャンセル   ',
        'cf_required_field': '必須項目が入力されていません。'
    },
    'en': {
        'cf_field_title': 'Field control settings',
        'cf_field_column1': 'Specify behavior',
        'cf_field_column2': 'Field with condition',
        'cf_field_column3': 'Condition',
        'cf_field_column4': 'Value',
        'cf_field_column5': 'Field to format',
        'cf_field_column6': 'Required settings for input',
        'cf_field_column1_radio0': 'Hiding fields',
        'cf_field_column1_radio1': 'Field cannot be entered',
        'cf_field_column3_option1': 'includes',
        'cf_field_column3_option2': 'doesn\'t include',
        'cf_required_field_column1_radio0': 'Make it mandatory',
        'cf_required_field_column1_radio1': 'Do not make it a required field',
        'cf_plugin_submit': '     Save   ',
        'cf_plugin_cancel': '  Cancel   ',
        'cf_required_field': 'Required field is empty.'
    }
};

// To switch the display by the login user's language (English display in the case of Chinese)
export const lang = kintone.getLoginUser().language;  //ログインユーザーの言語設定取得
const i18n = (lang in terms) ? terms[lang] : terms.en;  //ユーザー言語によてtermsを適用、terms内に言語がない場合英語

const configHtml = $('#cf-plugin').html();  //id:cf-pluginを取得
const tmpl = $.templates(configHtml);  //configHtmlをテンプレートにする
$('div#cf-plugin').html(tmpl.render({ 'terms': i18n }));  //テンプレートに設定言語を反映させる


export const createErrorMessage = (error_num, row_num) => {
    let user_leng = kintone.getLoginUser().language;
    const error_messages = {
        'ja': {
            '0': 'フィールド制御の設定を行ってください。',
            '1': `設定${row_num}の動作条件を設定してください。`,
            '2': `設定${row_num}の変更フィールドを設定してください。`
        },
        'en': {
            '0': 'Configure the field controls',
            '1': 'Please set the operating conditions in Setting ' + row_num,
            '2': 'Set the Change field in Setting ' + row_num
        }
    };

    if (!error_messages[user_leng]) {
        user_leng = 'en';
    }
    return error_messages[user_leng][error_num];
}