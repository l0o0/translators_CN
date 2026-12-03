{
	"translatorID": "452132bf-f9c5-4007-b406-ad92c88933b5",
	"label": "National Digital Library of Standards",
	"creator": "Liu8Can",
	"target": "^https?://(www\\.)?ndls\\.org\\.cn/standard/",
	"minVersion": "5.0",
	"maxVersion": "",
	"priority": 100,
	"inRepository": true,
	"translatorType": 4,
	"browserSupport": "gcsibv",
	"lastUpdated": "2026-12-03 07:22:00"
}

/*
	***** BEGIN LICENSE BLOCK *****

	Copyright © 2026 Liu8Can

	This file is part of Zotero.

	Zotero is free software: you can redistribute it and/or modify
	it under the terms of the GNU Affero General Public License as published by
	the Free Software Foundation, either version 3 of the License, or
	(at your option) any later version.

	Zotero is distributed in the hope that it will be useful,
	but WITHOUT ANY WARRANTY; without even the implied warranty of
	MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
	GNU Affero General Public License for more details.

	You should have received a copy of the GNU Affero General Public License
	along with Zotero. If not, see <http://www.gnu.org/licenses/>.

	***** END LICENSE BLOCK *****
*/

function detectWeb(doc, url) {
	if (url.includes('/standard/detail/') && doc.querySelector('.info-item-1-title .title')) {
		return 'standard';
	}
	else if (getSearchResults(doc, true)) {
		return 'multiple';
	}
	return false;
}

function getSearchResults(doc, checkOnly) {
	const items = {};
	let found = false;
	const rows = doc.querySelectorAll('.list-item-2-left-body');
	for (const row of rows) {
		const link = row.querySelector('a.title[href*="/standard/detail/"]');
		if (!link) continue;
		const href = link.href;
		const number = innerText(row, 'a.title[href*="/standard/detail/"]');
		const subtitle = innerText(row, '.title2');
		const title = subtitle ? `${number} ${subtitle}` : number;
		if (!href || !title) continue;
		if (checkOnly) return true;
		found = true;
		items[href] = title;
	}
	return found ? items : false;
}

async function doWeb(doc, url) {
	if (detectWeb(doc, url) == 'multiple') {
		const items = await Z.selectItems(getSearchResults(doc, false));
		if (!items) return;
		for (const itemUrl in items) {
			await scrape(await requestDocument(itemUrl), itemUrl);
		}
	}
	else {
		await scrape(doc, url);
	}
}

async function scrape(doc, url = doc.location.href) {
	const data = getLabeledData(
		doc.querySelectorAll('.info-item-1-info > div, .info-text > div'),
		row => innerText(row, '.title').replace(/[：:]$/, '')
			|| (row.firstChild ? row.firstChild.textContent.trim().replace(/[：:]$/, '') : ''),
		row => row.querySelector('.text') || row.querySelector('span')
	);

	const newItem = new Z.Item('standard');
	newItem.title = innerText(doc, '.info-item-1-content-title');
	newItem.language = /\p{Unified_Ideograph}/u.test(newItem.title) ? 'zh-CN' : 'en';

	const publisherOrCategory = data('发布单位或类别').replace(/^[^-]+-/, '');
	const isCategory = publisherOrCategory.endsWith('标准');
	const organization = isCategory ? '' : publisherOrCategory;
	const committee = data('归口单位');
	if (committee) {
		for (const name of committee.split(/[、;；]\s*/)) {
			const clean = name.trim();
			if (clean) {
				newItem.creators.push({
					lastName: clean,
					creatorType: 'author',
					fieldMode: 1
				});
			}
		}
	}
	else if (organization) {
		newItem.creators.push({
			lastName: organization,
			creatorType: 'author',
			fieldMode: 1
		});
	}

	if (organization) {
		newItem.organization = organization;
	}
	newItem.committee = committee;
	if (isCategory) {
		newItem.type = publisherOrCategory;
	}
	const rawNumber = innerText(doc, '.info-item-1-title .title');
	newItem.number = newItem.language == 'zh-CN'
		? rawNumber.replace(/(\d)-(\d{4})\b/, '$1—$2')
		: rawNumber;
	newItem.status = innerText(doc, '.info-item-1-title .label');
	newItem.date = ZU.strToISO(data('发布日期'));
	newItem.url = url;
	newItem.libraryCatalog = '国家标准馆';

	const extra = [];
	const descTitle = innerText(doc, '.info-item-1-content-desc');
	if (descTitle && descTitle != newItem.title) {
		if (newItem.language == 'zh-CN') {
			extra.push(`Original Title: ${descTitle}`);
		}
		else {
			extra.push(`Translated Title: ${descTitle}`);
		}
	}
	const applyDate = data('实施日期');
	if (applyDate) {
		extra.push(`Apply Date: ${ZU.strToISO(applyDate)}`);
	}
	const ccs = data('CCS分类');
	if (ccs) {
		const ccsMatch = /^[A-Z]\d+/.exec(ccs);
		extra.push(`CCS: ${ccsMatch ? ccsMatch[0] : ccs}`);
	}
	const ics = data('ICS分类');
	if (ics) {
		const icsMatch = /^[\d.]+/.exec(ics);
		extra.push(`ICS: ${icsMatch ? icsMatch[0] : ics}`);
	}
	if (extra.length) {
		newItem.extra = extra.join('\n');
	}

	newItem.attachments.push({
		title: 'Snapshot',
		document: doc
	});
	newItem.complete();
}

function getLabeledData(rows, labelGetter, dataGetter) {
	const labeledElm = {};
	for (const row of rows) {
		const label = labelGetter(row);
		if (label) {
			labeledElm[label] = dataGetter(row);
		}
	}
	return (label) => {
		const targetElm = labeledElm[label];
		return targetElm ? ZU.trimInternal(targetElm.innerText || targetElm.textContent) : '';
	};
}

/** BEGIN TEST CASES **/
var testCases = [
	{
		"type": "web",
		"url": "https://www.ndls.org.cn/standard/detail/523daa4c77f4f2668599a30713c0c76b",
		"items": [
			{
				"itemType": "standard",
				"title": "信息技术 数据质量评价指标",
				"creators": [
					{
						"lastName": "全国信息技术标准化技术委员会",
						"creatorType": "author",
						"fieldMode": 1
					}
				],
				"date": "2026-10-30",
				"committee": "全国信息技术标准化技术委员会",
				"extra": "Original Title: Information technology—Evaluation indicators for data quality\nApply Date: 2027-05-01\nCCS: L70\nICS: 35.240.01",
				"language": "zh-CN",
				"libraryCatalog": "国家标准馆",
				"number": "GB/T 36344—2026",
				"status": "未生效",
				"type": "国家标准",
				"url": "https://www.ndls.org.cn/standard/detail/523daa4c77f4f2668599a30713c0c76b",
				"attachments": [
					{
						"title": "Snapshot",
						"mimeType": "text/html"
					}
				],
				"tags": [],
				"notes": [],
				"seeAlso": []
			}
		]
	},
	{
		"type": "web",
		"url": "https://www.ndls.org.cn/standard/detail/2ac520b3426d21941d4b8e232271b7cd",
		"items": [
			{
				"itemType": "standard",
				"title": "Information technology — Coded representation of immersive media — Part 24: Conformance and reference software for scene description — Amendment 1: Conformance and reference software for scene description on haptics, augmented reality, avatar integration, interactivity and lighting",
				"creators": [
					{
						"lastName": "ISO/IEC JTC 1/SC 29",
						"creatorType": "author",
						"fieldMode": 1
					}
				],
				"date": "2026-12-01",
				"committee": "ISO/IEC JTC 1/SC 29",
				"extra": "Translated Title: 信息技术 沉浸式媒体的编码表示 第24部分:场景描述的一致性和参考软件 修改1:触觉、增强现实、化身集成、交互性和照明的场景描述的一致性和参考软件",
				"language": "en",
				"libraryCatalog": "国家标准馆",
				"number": "ISO/IEC 23090-24:2025/Amd 1:2026",
				"organization": "国际标准化组织",
				"shortTitle": "Information technology — Coded representation of immersive media — Part 24",
				"status": "现行",
				"url": "https://www.ndls.org.cn/standard/detail/2ac520b3426d21941d4b8e232271b7cd",
				"attachments": [
					{
						"title": "Snapshot",
						"mimeType": "text/html"
					}
				],
				"tags": [],
				"notes": [],
				"seeAlso": []
			}
		]
	},
	{
		"type": "web",
		"url": "https://www.ndls.org.cn/standard/index?a104=CN-GB&orderBy=-a101",
		"items": "multiple"
	}
]
/** END TEST CASES **/
