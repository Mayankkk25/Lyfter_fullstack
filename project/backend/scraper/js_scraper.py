from playwright.async_api import async_playwright, Page, TimeoutError as PlaywrightTimeout
from typing import Dict, Any, List
import asyncio
from scraper.parser import PageParser

class JSScraper:
    def __init__(self, timeout: int = 30000):
        self.timeout = timeout
        self.max_depth = 3
        self.scroll_pause = 2000

    async def scrape(self, url: str) -> Dict[str, Any]:
        async with async_playwright() as p:
            browser = await p.chromium.launch(headless=True)
            context = await browser.new_context(
                user_agent="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
            )
            page = await context.new_page()

            errors = []
            clicks = []
            scrolls = 0
            pages = [url]

            try:
                await page.goto(url, wait_until="networkidle", timeout=self.timeout)
                await page.wait_for_timeout(2000)

                click_result = await self._handle_clicks(page)
                clicks.extend(click_result)

                scroll_result = await self._handle_scrolling(page)
                scrolls = scroll_result

                html_content = await page.content()

                parser = PageParser(url)
                result = parser.parse(html_content)

                result["interactions"] = {
                    "clicks": clicks,
                    "scrolls": scrolls,
                    "pages": pages
                }
                result["errors"] = errors

            except PlaywrightTimeout as e:
                errors.append({
                    "message": f"Timeout: {str(e)}",
                    "phase": "render"
                })
                html_content = await page.content() if page else "<html></html>"
                parser = PageParser(url)
                result = parser.parse(html_content)
                result["interactions"] = {
                    "clicks": clicks,
                    "scrolls": scrolls,
                    "pages": pages
                }
                result["errors"] = errors

            except Exception as e:
                errors.append({
                    "message": str(e),
                    "phase": "render"
                })
                parser = PageParser(url)
                result = parser.parse("<html></html>")
                result["interactions"] = {
                    "clicks": clicks,
                    "scrolls": scrolls,
                    "pages": pages
                }
                result["errors"] = errors

            finally:
                await browser.close()

            return result

    async def _handle_clicks(self, page: Page) -> List[str]:
        clicks = []

        tab_selectors = [
            '[role="tab"]',
            'button[aria-controls]',
            '.tab',
            '[data-tab]'
        ]

        for selector in tab_selectors:
            try:
                tabs = await page.query_selector_all(selector)
                for idx, tab in enumerate(tabs[:3]):
                    try:
                        await tab.click(timeout=3000)
                        await page.wait_for_timeout(1000)
                        clicks.append(f"{selector}:nth-of-type({idx + 1})")
                    except:
                        pass
                if tabs:
                    break
            except:
                pass

        load_more_selectors = [
            'button:has-text("Load more")',
            'button:has-text("Show more")',
            'button:has-text("View more")',
            'a:has-text("Load more")',
            '[class*="load-more"]',
            '[class*="show-more"]'
        ]

        for selector in load_more_selectors:
            try:
                for _ in range(self.max_depth - 1):
                    button = await page.query_selector(selector)
                    if button:
                        await button.click(timeout=3000)
                        await page.wait_for_timeout(2000)
                        clicks.append(selector)
                    else:
                        break
            except:
                pass

        return clicks

    async def _handle_scrolling(self, page: Page) -> int:
        scrolls = 0

        pagination_selectors = [
            'a:has-text("Next")',
            'a:has-text("next")',
            'button:has-text("Next")',
            '[aria-label*="next" i]',
            '.pagination a:last-child',
            'a[rel="next"]'
        ]

        for _ in range(self.max_depth - 1):
            clicked = False
            for selector in pagination_selectors:
                try:
                    next_button = await page.query_selector(selector)
                    if next_button:
                        await next_button.click(timeout=3000)
                        await page.wait_for_timeout(2000)
                        scrolls += 1
                        clicked = True
                        break
                except:
                    pass
            if not clicked:
                break

        if scrolls == 0:
            try:
                for i in range(self.max_depth):
                    previous_height = await page.evaluate("document.body.scrollHeight")
                    await page.evaluate("window.scrollTo(0, document.body.scrollHeight)")
                    await page.wait_for_timeout(self.scroll_pause)

                    new_height = await page.evaluate("document.body.scrollHeight")

                    scrolls += 1

                    if new_height == previous_height:
                        break
            except:
                pass

        return scrolls
