import sys
import json
import time
import random
from selenium import webdriver
from selenium.webdriver.chrome.options import Options
from selenium.webdriver.common.by import By
from selenium.webdriver.chrome.service import Service
from webdriver_manager.chrome import ChromeDriverManager

def get_driver():
    chrome_options = Options()
    # chrome_options.add_argument("--headless") # Keep visible for now
    chrome_options.add_argument("--disable-blink-features=AutomationControlled")
    chrome_options.add_argument("--start-maximized")
    chrome_options.add_argument("user-agent=Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/115.0.0.0 Safari/537.36")
    
    service = Service(ChromeDriverManager().install())
    return webdriver.Chrome(service=service, options=chrome_options)

# --- STRICT FILTER FUNCTION ---
def is_relevant_product(title, query):
    title_lower = title.lower()
    query_lower = query.lower()
    
    # 1. BLOCK JUNK (Blacklist)
    negative_keywords = [
        "case", "cover", "glass", "guard", "screen protector", "film",
        "holder", "stand", "tripod", "stick", "cable", "charger", "adapter",
        "usb", "bumper", "silicon", "skin", "back panel", "tempered",
        "earphone", "headphone" # Added these as common unwanted items
    ]
    
    for word in negative_keywords:
        if word in title_lower:
            return False
            
    # 2. STRICT MATCH: ALL words in query must represent in title
    # Example: Query "Samsung A15" -> Title MUST contain "Samsung" AND "A15"
    query_words = query_lower.split()
    
    for word in query_words:
        # We strip common symbols to avoid issues
        clean_word = word.replace("-", "").strip()
        if len(clean_word) > 1: # Ignore single letters
            if clean_word not in title_lower:
                return False # If any word is missing, reject it
    
    return True

# --- INDIVIDUAL SCRAPERS ---

def scrape_amazon(driver, query):
    results = []
    try:
        driver.get(f"https://www.amazon.in/s?k={query}")
        time.sleep(2)
        
        # Scroll multiple times to load ALL items
        for _ in range(3): 
            driver.execute_script("window.scrollBy(0, 800);")
            time.sleep(1)
        
        items = driver.find_elements(By.CSS_SELECTOR, "div[data-component-type='s-search-result']")
        
        for item in items:
            try:
                title = item.find_element(By.CSS_SELECTOR, "h2 span").text
                
                # STRICT FILTER
                if not is_relevant_product(title, query): continue

                price_text = item.find_element(By.CSS_SELECTOR, ".a-price-whole").text
                price = int(price_text.replace(",", "").replace(".", ""))
                
                try: link = item.find_element(By.XPATH, ".//a[contains(@href, '/dp/')]").get_attribute("href")
                except: link = item.find_element(By.CSS_SELECTOR, "h2 a").get_attribute("href")
                
                image = item.find_element(By.CSS_SELECTOR, "img.s-image").get_attribute("src")
                
                results.append({ "title": title, "price": price, "link": link, "image": image, "platform": "Amazon" })
            except: pass
    except: pass
    return results

def scrape_snapdeal(driver, query):
    results = []
    try:
        driver.get(f"https://www.snapdeal.com/search?keyword={query}&sort=rlvncy") 
        time.sleep(2)
        
        # Scroll multiple times
        for _ in range(4):
            driver.execute_script("window.scrollBy(0, 800);")
            time.sleep(1)

        items = driver.find_elements(By.CSS_SELECTOR, "div.product-tuple-listing")
        
        for item in items:
            try:
                title = item.find_element(By.CSS_SELECTOR, "p.product-title").text
                
                if not is_relevant_product(title, query): continue

                price = int(item.find_element(By.CSS_SELECTOR, "span.product-price").text.replace("Rs.", "").replace(",", "").strip())
                link = item.find_element(By.CSS_SELECTOR, "a.dp-widget-link").get_attribute("href")
                
                image_elem = item.find_element(By.CSS_SELECTOR, "img.product-image")
                image = image_elem.get_attribute("src")
                if not image or "lazy" in image:
                    image = image_elem.get_attribute("data-src") or image_elem.get_attribute("srcset")
                if not image: image = "https://via.placeholder.com/150"

                results.append({ "title": title, "price": price, "link": link, "image": image, "platform": "Snapdeal" })
            except: pass
    except: pass
    return results

def scrape_croma(driver, query):
    results = []
    try:
        driver.get(f"https://www.croma.com/searchB?q={query}")
        time.sleep(3)
        
        for _ in range(3):
            driver.execute_script("window.scrollBy(0, 800);")
            time.sleep(1)

        items = driver.find_elements(By.CSS_SELECTOR, "li.product-item")
        
        for item in items:
            try:
                title = item.find_element(By.CSS_SELECTOR, "h3.product-title").text
                
                if not is_relevant_product(title, query): continue

                price_text = item.find_element(By.CSS_SELECTOR, "span.amount").text
                price = int(float(price_text.replace("₹", "").replace(",", "")))
                link = item.find_element(By.TAG_NAME, "a").get_attribute("href")
                image = item.find_element(By.CSS_SELECTOR, "div.product-img img").get_attribute("src")
                results.append({ "title": title, "price": price, "link": link, "image": image, "platform": "Croma" })
            except: pass
    except: pass
    return results

# --- MAIN CONTROLLER ---

def scrape_all(query):
    driver = get_driver()
    all_results = []
    
    scrapers = [scrape_amazon, scrape_snapdeal, scrape_croma]
    
    # Print to stderr so it doesn't mess up the JSON output
    print(f"DEBUG: Starting strict scrape for '{query}'...", file=sys.stderr)
    
    for scraper in scrapers:
        try:
            data = scraper(driver, query)
            all_results.extend(data)
        except Exception as e:
            print(f"DEBUG: Error in scraper: {e}", file=sys.stderr)

    driver.quit()
    
    # Add IDs
    for res in all_results:
        res['id'] = str(random.randint(10000, 99999))
        
    return all_results

if __name__ == "__main__":
    query = sys.argv[1] if len(sys.argv) > 1 else "laptop"
    data = scrape_all(query)
    # Sort cheapest first
    data.sort(key=lambda x: x['price'])
    print(json.dumps(data)) 