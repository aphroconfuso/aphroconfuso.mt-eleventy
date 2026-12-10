const cachedPostFetch = require('../src/cachedPostFetch.js');
const slugifyMaltese = require("../src/slugifyMaltese.js");
const cheerio = require("cheerio");

function getH6Titles(body) {
  const $ = cheerio.load(body || "");
  return $("h6")
    .map((_, element) => $(element).text().trim())
    .get();
}

async function getManualIndex() {
	const fetchStatus = process.env.NODE_ENV === 'development' ? 'PREVIEW' : 'LIVE';

	try {
		const data = await cachedPostFetch("https://cms.aphroconfuso.mt/graphql", {
			body: JSON.stringify({
				query: `{
					manualIndex {
						data {
							attributes {
								section {
									manualpages {
										data {
											id
											attributes {
												key
												title
												body
											}
										}
									}
									sectionindex {
										data {
											id
											attributes {
												key
												title
												body
											}
										}
									}
								}
							}
						}
					}
				}`,
			}),
		});

		const response = await data;

		if (response.errors) {
			response.errors.forEach((error) => console.log(error.message));
			throw new Error("Houston... We have a CMS problem");
		}

	const sections = response.data.manualIndex.data.attributes.section;

	const items = sections.map((section, i) => {
		return {
			number: `${i + 1}.`,
			title: section.sectionindex?.data?.attributes?.title,

			sectionindex: section.sectionindex.data
				? {
						number: `${i + 1}.`,
						slug: 'manwal-' + slugifyMaltese(section.sectionindex.data.attributes.title),
						title: section.sectionindex.data.attributes.title,
						body: section.sectionindex.data.attributes.body,
					}
				: null,

			manualpages: section.manualpages.data.map((page, j) => {
				const atts = page.attributes;
				// GENERICISE
				const cleanedBody = atts.body.replace(/ data-.*?=".*?"/gmi, "").replace(/fx-(\d)/gmi, "fx$1");
				const anchoredBody = cleanedBody.replace(/(<h[56])>(.*?)(<\/h[56]>)/gmi, (full, openingTag, headline, closingTag) => `<hr>${ openingTag } id="${ slugifyMaltese(headline) }">${ headline }${ closingTag }`)

				return {
					number: `${i + 1}.${j + 1}`,
					key: atts.key || slugifyMaltese(atts.title),
					slug: 'manwal-' + slugifyMaltese(atts.title),
					title: atts.title,
					body: anchoredBody,
					h6: getH6Titles(cleanedBody),
				};
			}),
		};
	});

		return items;

	} catch (error) {
		throw new Error(error);
	}
}

module.exports = getManualIndex;
